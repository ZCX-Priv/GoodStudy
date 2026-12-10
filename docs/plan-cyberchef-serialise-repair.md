# 计划 · 修复 CyberChef「界面正常但功能挂掉」

> 状态：已执行（2026-12-08）· 执行记录见文末
> 目标仓库：`C:\Users\赵晨旭\Desktop\GoodStudy`
> 关联：`docs/plan-cyberchef-chrome80-fix.md`（上一轮降级）、`docs/05-chrome60.md`、`docs/10-cryptography.md`
> 本轮所有结论均为实测，非推断；证据在第五节逐条列出。

## 一、任务摘要

上一轮为了让 CyberChef 在 Chrome 80 / Win7 上跑起来，写了 `scripts/downgrade-cyberchef-chrome80.mjs` 做产物降级。降级本身达到了目的（界面能出来了），但**脚本里有一处字符串替换写错，把 CyberChef 的 `Serialise` 模块改坏了**：

- 错误效果：该模块一加载就抛 `TypeError: Cannot read properties of undefined (reading 'get')`；
- 用户可见效果：**Serialise 模块的所有操作（CBOR / BSON / MessagePack / Avro 等 30+ 个）点了完全不响应，没有任何错误提示**；
- 更糟的是，只要一次 recipe 里含 Serialise 操作，`loadRequiredModules` 的同步循环会在此处中断，**同一 recipe 里排在后面的模块也不会被加载**，整条流水线像"死掉"一样。

本轮目标：修掉这个 bug，并把"只验语法不验运行"这个流程漏洞补上，避免下次换版本再犯。

三条硬约束（沿用上一轮）：

1. **不改 CyberChef 的功能、界面、体积结构**；
2. **改动面收在 `CyberChef/modules/Serialise.js` + 降级脚本 + 文档**，不碰 `src/`、`build/`、`vite.config.ts`；
3. Chrome 80 / Win7 兼容不能倒退。

## 二、根因（字符级定位）

原始产物由 terser 压缩，静态私有字段声明是 **`static#t`（`static` 与 `#` 之间没有空格）**：

```js
class ll{static#t=new Map;tag;contents;...}
```

`scripts/downgrade-cyberchef-chrome80.mjs` 的 `rewriteStaticPrivateFields()` 做的事是「把类体里所有 `#t` 文本替换成 `__gs_t`」：

```js
const reField = new RegExp('#' + field + '(?![A-Za-z0-9_$])', 'g');
const rewritten = body.replace(reField, '__gs_' + field);   // ← 问题在这里
```

因为原文 `static#t` 中间没有空格，替换后变成：

```js
class ll{static__gs_t=new Map;...}      // ← 一个名叫 static__gs_t 的「实例字段」
```

而所有引用处仍是 `ll.#t` → `ll.__gs_t`、`this.#t` → `this.__gs_t`：

```js
static registerDecoder(t,e,r){const n=this.__gs_t.get(t); ...}   // ll.__gs_t === undefined
```

于是模块**顶层执行阶段**就抛 `Cannot read properties of undefined (reading 'get')`。

> 为什么不是别的原因：`#t` 全部 10 处引用都在静态上下文（`ll.#t` 或静态方法里的 `this.#t`），语义上把静态私有字段改成静态公有字段是完全等价的；唯一的错误就是**声明的 `static` 与字段名被粘成了一个标识符**。

## 三、现状分析（实测）

### 3.1 坏在哪、坏多大

| 检查项 | 结果 |
|---|---|
| `modules/Serialise.js` 里的错误形态 | `class ll{static__gs_t=new Map;...}`（`badStatic` 命中 1 处） |
| vm 沙箱执行 `Serialise.js` | **FAIL** `undefined is not an object (evaluating 'this.__gs_t.get')` |
| 浏览器实测 `CBOR Decode` | console：`[ChefWorker]: Loading Serialise module` → `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'get')` |
| 全模块一次性加载 | Ciphers ✅ → Encodings ✅ → Image ✅ → Crypto ✅ → **Serialise ❌** → 其后 **19 个模块全部不再加载** |
| 23 个 modules 全量沙箱执行 | 只有 `Serialise.js` 因降级失败（`Jq.js`/`Shellcode.js`/`PGP.js` 的报错是沙箱缺 `self.location`/`Buffer`，非真问题） |

### 3.2 没坏的（同样实测，说明修复面很窄）

| 操作 | 所属模块 | 实测输出 |
|---|---|---|
| `From Base64`（输入 `SGVsbG8=`） | Encodings（未降级） | `Hello` ✅ |
| `MD5`（输入 `abc`） | Hashing（已降级） | `900150983cd24fb0d6963f7d28e17f72` ✅ |
| `JavaScript Parser` | Code（已降级） | 正常输出 JSON ✅ |
| `AES Encrypt` | Crypto（已降级） | 模块加载成功（仅参数报错） ✅ |

也就是说：**降级流水线本身是有效的，只坏了一个模块**。Serialise 失败后 worker 不会整个废掉，重试其他模块级操作仍能用。

### 3.3 为什么用户会觉得「全部功能全挂」

1. CyberChef 的错误是 `Uncaught (in promise)`，**UI 不弹任何提示**，输出区保持上一次的内容或空白 —— 肉眼就是「点了没反应」；
2. Serialise 是「数据格式」大类的主力（CBOR / BSON / MessagePack / Avro / Avro to JSON …），连着试几个都是它；
3. `loadRequiredModules` 是 `forEach + importScripts` 同步循环，且**不在 `_runRecipe` 的 try 块内**，所以一旦命中 Serialise，整个 recipe 后面的模块都不会加载 —— 组合 recipe（例如"From Hex → CBOR Decode → To JSON"）除了第一步全废；
4. 「自动执行」是默认勾选的，输入一变就 bake，失败会反复发生。

### 3.4 其它已确认事实

| 项 | 值 |
|---|---|
| 界面状态 | 完全正常：506 个操作 / 17 个分类 / preloader 正常退场 / 0 个加载期报错 |
| 宿主 iframe | `stage__frame--active stage__frame--ready`，opacity 1，pointer-events auto，无遮罩残留 |
| dev server | `127.0.0.1:5173` 正在运行，中间件 MIME / 路径映射正常 |
| 备份 | `.cache/cyberchef-chrome80-backup/2026-12-07T14-10-50-913Z/` 完好（含 `Serialise.js` 657 KB 原件） |
| `dist/` | **是降级前旧产物**：`main.js` 13374 KB、`Serialise.js` 657 KB，与 `resources/` 当前状态（13811 / 718 KB）不一致 |
| 体积 | `resources/03-cryptography/CyberChef`: Serialise 657→718 KB，main.js 13374→13811 KB |

## 四、涉及文件

| 动作 | 路径 | 说明 |
|---|---|---|
| 改 | `scripts/downgrade-cyberchef-chrome80.mjs` | `rewriteStaticPrivateFields()` 补空格 + 同名字段守卫；新增运行时自检 |
| 恢复后重降 | `resources/03-cryptography/CyberChef/modules/Serialise.js` | 从备份恢复 657 KB 原件 → 重跑脚本，得到 718 KB 正确产物 |
| 改（可选） | `dist/` | 当前是降级前旧产物；`npm run build` 重建才与 dev 一致 |
| 改 | `docs/plan-cyberchef-chrome80-fix.md` | 追加「复盘」：只验语法不验运行导致漏检 |
| 改 | `docs/10-cryptography.md`、`docs/05-chrome60.md` | 流水线说明补一条运行时自检要求 |

不动：`assets/main.js`（5 段内联 worker 实测语法+运行均 OK，且无 `static#` 改写）、`modules/{Code,Crypto,Hashing}.js`、`i18n/*`、`src/`、`build/`、`vite.config.ts`、`item.json`。

## 五、分步执行方案

### 步骤 1 · 修 `rewriteStaticPrivateFields()`（核心）

声明处单独处理，保证 `static` 与字段名之间有空格：

```js
let body = out.slice(start, end);
/* 1) 声明处：static#field → static __gs_field（必须补空格，terser 产物里 static 与 # 紧邻） */
body = body.replace(new RegExp('static\\s*#' + field + '(?![A-Za-z0-9_$])', 'g'), 'static __gs_' + field);
/* 2) 其余引用：#field → __gs_field */
body = body.replace(new RegExp('#' + field + '(?![A-Za-z0-9_$])', 'g'), '__gs_' + field);
```

同时加守卫：若同一类体里**既有实例 `#field` 又有 `static #field`**，改名会让实例访问漂移，直接抛错停下，不猜。

为什么必须继续手工改写：实测把原始 `Serialise.js` 直接交给 `esbuild.transform(target:'chrome80')`，输出里仍是 `static#t` + 一堆 `#private` —— **esbuild 不降静态私有字段**，Chrome 80 会解析失败。所以上一轮的判断是对的，错的只是替换细节。

### 步骤 2 · 给脚本加「运行时自检」（防复发）

现在脚本只有 `assertChrome80Safe()`（语法扫描）和 `new Function()`（能解析），**两者都发现不了本次的 bug**。新增一段：

- 对 5 个 `modules/*.js` 与 5 段内联 worker 源码，逐个丢进 `node:vm` 沙箱（mock `self`/`postMessage`/`importScripts`/`TextEncoder` 等）**实际执行一次**；
- 任一抛异常 → 打印文件名 + 错误 + 栈首行 → 非零退出，**不写盘**；
- 期望：23 个 modules 里真实失败数为 0（`Jq`/`Shellcode`/`PGP` 在沙箱里的已知缺环境报错做成白名单，并写明原因）。

这一步是本轮最关键的流程补丁：它能把「语法过了但运行时炸」挡在落盘之前。

### 步骤 3 · 恢复 + 重新降级

1. 从 `.cache/cyberchef-chrome80-backup/2026-12-07T14-10-50-913Z/modules/Serialise.js` 还原到 `resources/03-cryptography/CyberChef/modules/Serialise.js`；
2. `node scripts/downgrade-cyberchef-chrome80.mjs` —— 其余 4 个文件靠首行 `goodstudy:chrome80-downgraded` 标记跳过，只有 Serialise 会重新降级；
3. 脚本自检必须全绿。

### 步骤 4 · 端到端验证（真实浏览器）

| # | 检查 | 通过标准 |
|---|---|---|
| 1 | 全模块一次性加载（24 个模块各取 1 个操作组 recipe） | console 出现 24 条 `Loading X module`，**0 条 error** |
| 2 | `CBOR Decode`（`a1 61 61 01` / Hex） | 输出 `{"a":1}` |
| 3 | `BSON deserialise`、`From MessagePack`、`Avro to JSON` | 各有正确输出，无 `Uncaught (in promise)` |
| 4 | 回归：`From Base64` / `MD5` / `AES Encrypt` / `JavaScript Parser` | 与本次实测一致 |
| 5 | 宿主 iframe 内（`127.0.0.1:5173` → 密码学基础 → CyberChef） | 同 2–4 全部通过 |
| 6 | 体积 | Serialise 718 KB ±2%，总量不超上一轮基线 |

### 步骤 5 · 重建 `dist/`（需你点头）

当前 `dist/resources/.../CyberChef` 是**降级前**的旧产物（`Serialise.js` 657 KB、`main.js` 13374 KB）。如果部署用的是 `dist/`，那么它跑的是「未降级版本」——现代浏览器正常、Chrome 80 会挂，且与你现在看到的现象不是同一个东西。

`npm run build`（`tsc --noEmit && vite build && node scripts/precompress.mjs`）会重跑 `closeBundle()` 把 `resources/` 整体拷进 `dist/` 并重新生成 `.gz`。

### 步骤 6 · 文档

- `docs/plan-cyberchef-chrome80-fix.md`：追加「复盘」——`static#t` 丢空格、只在运行时暴露、自检为何漏掉；
- `docs/10-cryptography.md` §Chrome 80 降级流水线：补「脚本自带运行时自检，不绿不许落盘」；
- `docs/05-chrome60.md`：补一条「字符串内联代码/手工字符串改写，必须过运行时自检」。

## 六、验收方式

| 项 | 方法 | 判据 |
|---|---|---|
| 语法级 | 脚本内置 `assertChrome80Safe()` | `??=` / `||=` / `&&=` / `#private` / `static {` 命中 0 |
| **运行时级（新增）** | 脚本内置 vm 自检 | 23 个 modules + 5 段 worker 实际执行 0 异常 |
| 结构级 | 产物仍以 `/*! For license…*/` 开头、`})();` 收口；`main.js` 仍 2 行 | 全部通过 |
| 功能级 | 步骤 4 的 6 项 | 全绿 |
| 体积 | 与备份比对 | Serialise ≤ 730 KB，总量增量 ≤ 1 MB |
| Chrome 80 | 语法集等价证明（沿用上一轮方案 A）；真机需下载便携版 Chrome 80 | 见「待确认」 |

## 七、假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 只修 `Serialise.js`，其余 4 个已降级文件不动 | 23 个 modules 全量沙箱执行 + 浏览器实测，只有它失败 |
| 2 | 继续手工改写静态私有字段，不交给 esbuild | 实测 `esbuild.transform(target:'chrome80')` 输出仍含 `static#t` 与 `#private`，Chrome 80 会挂 |
| 3 | `static#t` → `static __gs_t` 语义等价 | `#t` 的 10 处引用全在静态上下文（`ll.#t` 或静态方法 `this.#t`），改名后访问目标一致 |
| 4 | 加 vm 运行时自检，而不是只加更多语法规则 | 本次 bug 语法完全合法（`static__gs_t` 是合法的实例字段名），只有跑起来才暴露 |
| 5 | 用备份原件重降，不在坏产物上二次降级 | `Serialise.js` 私有字段降级不幂等（上一轮已记录），必须在原件上重做 |
| 6 | 不改 `main.js` 与那 5 段内联 worker | 实测：语法全绿、5 段 worker 在 vm 里均能执行、无 `static#` 改写 |
| 7 | 不动宿主 iframe / 加载遮罩 | 实测 iframe 状态完全正常（ready 类已加、无遮罩、pointer-events auto） |

## 八、风险点与注意事项

1. **`Serialise.js` 是 718 KB 单文件产物**，改错会让 CyberChef 的「数据格式」整类不可用。防线：备份在用（`.cache/cyberchef-chrome80-backup/2026-12-07T14-10-50-913Z/`）、脚本自检不绿不落盘、落盘后立刻端到端跑。
2. **同名字段守卫**：若某类同时有实例 `#x` 与 `static #x`，统一改名会让实例访问漂移。目前 `Serialise.js` 不存在这种情况（`#t` 是唯一被改写的静态私有字段），但守卫必须留着，换版本才安全。
3. **`baking` 状态**：`loadRequiredModules` 抛错不在 `_runRecipe` 的 try 内，`app.baking` 可能短暂卡在 `true`；虽然实测后续 bake 能自恢复，但这条路径没有官方兜底，修好后应再确认一次。
4. **`dist/` 与 `resources/` 不一致**：如果不重建 dist，部署版本的行为和 dev 版本不同。这是独立于本 bug 的隐患。
5. **Chrome 80 真机仍未验**：与上一轮相同，本轮只能给「语法集等价 + polyfill 兜底」证明；真机验证需下载约 130 MB 便携版 Chrome 80。
6. **不存在"polyfill 拖垮功能"这条路径**：`i18n/compat.js` 带 `if (typeof X !== 'function')` 守卫，现代浏览器直接跳过；本次故障与 polyfill 无关。

## 九、待确认

1. **现象核对**：你说的"全部功能全挂"具体是——(a) 只有 CBOR/BSON/MessagePack 这类点了没反应；(b) MD5/Base64 这类也不响应；(c) 整个页面连按钮都点不动。这决定要不要追加排查（若 (b)/(c)，我这轮的实测结论需要扩围）。
2. **是否重建 `dist/`**：现在 dist 是降级前的旧产物。
3. **是否要 Chrome 80 真机验证**（需下载便携版，约 130 MB）。

## 十、参考资料

- 证据：`resources/03-cryptography/CyberChef/modules/Serialise.js` 中的 `class ll{static__gs_t=new Map;…}`
- 原件：`.cache/cyberchef-chrome80-backup/2026-12-07T14-10-50-913Z/modules/Serialise.js` 中的 `class ll{static#t=new Map;…}`
- 脚本：`scripts/downgrade-cyberchef-chrome80.mjs:376-408`（`rewriteStaticPrivateFields`）
- 上一轮计划：`docs/plan-cyberchef-chrome80-fix.md`
- 兼容清单：`docs/05-chrome60.md` §2
- CyberChef 版本与来源：`docs/10-cryptography.md` §1

## 十一、执行记录（2026-12-08）

用户确认：现象为「CBOR/BSON/MessagePack/Avro 这类点了没反应」，与本节实测一致；追加项选「重建 dist/」；Chrome 80 真机验证本轮不做。

| 步 | 结果 |
|---|---|
| 修 `rewriteStaticPrivateFields()` | 声明处先补空格再替换；新增同名字段守卫与 `static__gs_*` 粘连断言 |
| 加运行时自检 | `assertRunsWithoutError()`：产物丢进 `vm` 沙箱真跑；tesseract 因 emscripten 环境依赖列为 `skip` |
| 自检有效性验证 | 在**未修复**的产物上跑 `--check` → 被拦住：`[modules/Serialise.js] 降级产物运行时抛错：Cannot read properties of undefined (reading 'get')`，退出码 1 |
| 恢复 + 重降 | 备份原件 672631 B → 产物 735328 B（718 KB）；`ll.static#t → static __gs_t（10 处）`，`static__gs_` 粘连 0 处 |
| 全模块加载 | 24 个模块一次性烘烤：只有业务错 `Invalid file type.`，无任何模块加载错误 |
| Serialise 往返 | BSON `{"a":1}` → `{"a": 1}` ✅；CBOR ✅；MessagePack ✅ |
| 回归 | `From Base64 → To Hex`(`SGVsbG8=`) = `48 65 6c 6c 6f` ✅；`To Hex`(`Hello`) = `48 65 6c 6c 6f` ✅；`JavaScript Parser` ✅ |
| 宿主 iframe | `Loading Serialise module` 后**无任何 error**（修复前是 `Uncaught (in promise) TypeError`） |
| 重建 dist | `npm run build` 通过（tsc 0 错、gz 265 个 / br 239 个、失败 0）；`dist/.../Serialise.js` 718 KB 且含 `static __gs_t`，与 `resources/` 逐字节一致 |

遗留：Chrome 80 真机仍未验（与上一轮相同，依赖「语法集等价 + polyfill」证明）。
