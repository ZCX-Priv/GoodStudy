# Chrome 61 实测卡在 21% — 分流修复计划

> 状态：**已批准并执行** · 2026-12-10
> 执行结果：dev(5173) 与 dist(preview) 在 Chromium 61.0.3159.0 上均跑到首屏 100%、控制台零异常、只下载自己那一份；现代 Edge 只请求现代包、HMR 不变。详见 §9。
> 现场：桌面便携版 Chromium **61.0.3159.0**（`C:\Users\赵晨旭\Desktop\chrome-61`）
> 触发：用该浏览器访问 `http://127.0.0.1:5173`，首屏进度停在 **21%** 不再前进

---

## 1. 任务摘要

把「Chrome 61 打开站点卡在 21%」定位到根因并修掉，让 Chrome 60/61 这条老浏览器通道**真的能跑起来**，同时不改变现代浏览器的加载路径与产物。

根因不是进度条算法，而是 **`type="module"` + `nomodule` 这套二分法判错了人**：它能区分「支不支持 module（61 起支持）」，却区分不了「支不支持 `?.` / `??`（80 起支持）」。Chrome 61 落在「支持 module、不支持 `?.`」的夹缝里，被送进 chrome80 现代包，解析期即死。

---

## 2. 现状分析

### 2.1 实测复现（Chrome 61 + CDP，非推断）

用 CDP 连上真实 Chromium 61（`--remote-debugging-port=9223 --no-sandbox`），逐项取证：

| 现场 | 观测结果 | 结论 |
|---|---|---|
| dev `http://127.0.0.1:5173/` | `bootState = {"cur":21,"target":8,"text":"21%","finished":false}`；`--bg-cat` 读到空串；`#root` 子节点 0 | 只有 `shown`(8) 里程碑到达，`styled`(22) 从未到达 → 封顶在 21 |
| 同上，异常 | `SyntaxError: Unexpected token .` @ `/@vite/client`、`/src/main.tsx` | 每个 dev 模块都带 `import.meta.hot`，Chrome 61 解析不了 `import.meta`（Chrome 64 起） |
| 同上，能力探测 | `optionalChaining / nullishCoalescing / importMeta / dynamicImport` 全部 `SyntaxError`；`moduleScriptSupported = true` | 61 支持 module，但不支持 `?.`、`??`、`import.meta`、`import()` |
| dist `http://127.0.0.1:4173/`（`vite preview`） | `bootState = {"cur":54,"target":22,...}`；`--bg-cat = #fbfaf7`；`#root` 子节点 0 | `styled` 到了（CSS 是独立 `<link>`），`module`(58) 没到 → 封顶 57；**说明 61 根本没走 legacy 包** |
| 同上，异常 | `SyntaxError: Unexpected token {` @ `assets/index-CZtusXx1.js` | 现代包里有 `??`（Chrome 80 起），整包作废 |
| 强制注入 `polyfill-chrome60.js` + `index-CZtusXx1.legacy.js` | `{"cur":100,"target":100,"text":"100%","finished":true}`、`#boot` 已移除、`#root` 子节点 1 | **legacy 产物本身在 61 上完全正常**，问题只在「它没被加载」 |
| 课件页 `resources/01-computer-basics/ascii/` | 页面上 `polyfill-chrome60.js` 标签 `nomodule=true`，`Object.fromEntries / Array.at / ResizeObserver / globalThis` 全为 `undefined` | 课件页的垫片在 61 上被同样跳过 |

### 2.2 三个缺陷（同一根因，三处伤口）

**缺陷 1 · dev 5173 在 Chrome 61 不可能跑通（不可修）**
Vite 5 的 dev 客户端、CSS 注入模块、React Refresh 全部使用 `import.meta`，而 Chrome 61 缺它；这是**解析期**错误，polyfill 无从介入。dev 服务器本身就是「只服务现代浏览器」的形态。

**缺陷 2 · dist 的分流判据把 61–79 送错了通道（必修）**
`build-chrome60-legacy.mjs` 生成的是：

```html
<script nomodule src=".../polyfill-chrome60.js"></script>
<script nomodule src=".../index-<hash>.legacy.js"></script>
<script type="module" src=".../index-<hash>.js"></script>
```

`nomodule` 自 Chrome 61 起就被识别（它和 module 同批上线），所以 **61–79 会跳过两份 nomodule、执行 chrome80 现代包**。实测正是 54%→57% 卡死。

**缺陷 3 · 课件页垫片同样被 `nomodule` 挡在 61–79 之外（必修）**
60 个课件页都用 `<script nomodule src="../../_shared/polyfill-chrome60.js">` 引垫片。61–79 拿了 `nomodule` 的语义，等于**没有垫片**：`Object.fromEntries`(73)、`Array.at`(92)、`ResizeObserver`(64)、`globalThis`(71) 全缺。`hardware.js` 里 `ResizeObserver` 没有守卫，61 上直接 TypeError。

> 附带说明：`docs/plan-chrome60-compat.md` §3.1 与 `docs/05-chrome60.md` §1 把「HTML 加载」写成 `type="module"` + `nomodule` 二分，隐含假设「只有 60 需要降级、61 及以上都是现代浏览器」。这条假设错了，是本次事故的文档层起因。

### 2.3 已有的、可复用的资源

| 资源 | 现状 |
|---|---|
| `scripts/build-chrome60-legacy.mjs` | 已能把 `dist/assets/index-*.js` 用 esbuild 重打成 `chrome60` IIFE，并断言 0 命中禁用语法 —— **只需改它往 HTML 里注入什么** |
| `resources/_shared/polyfill-chrome60.js` | 382 行、全能力检测、纯 ES5，覆盖 60 缺的运行时 API，本身不用动 |
| `scripts/check-chrome60.mjs` | 静态扫描器（`?.`/`??`/BigInt 字面量…），可复用作产物断言 |
| `scripts/check-boot-tokens.mjs` | build 期强校验 `index.html` 的 6 个 `--boot-*` 镜像与 `tokens.css` 一致 |
| legacy 产物 | `dist/assets/index-CZtusXx1.legacy.js`（322 KB）实测在 61 上跑到 100% |

---

## 3. 涉及的文件 / 模块

| 路径 | 改动性质 | 说明 |
|---|---|---|
| `scripts/build-chrome60-legacy.mjs` | 改 | 注入物从「两份 `nomodule` + 原 module 标签」改为一段 **ES5 引导器**（能力探测 + `document.write` 二选一） |
| `index.html` | 改 | ①首屏进度引擎补「失败态」：入口脚本加载/解析失败时立刻给出明确文案，不再干停 21% 等 18 秒；②注释写明 dist 侧会被引导器替换 |
| `resources/_shared/polyfill-chrome60-loader.js` | 新增 | ~12 行 ES5：缺 API 才用 `document.write` 同步引垫片（见 §6 决策 D3） |
| `resources/*/*/index.html`（60 个） | 改 | `<script nomodule src=…polyfill-chrome60.js>` → `<script src=…polyfill-chrome60-loader.js>`（单行机械替换） |
| `vite.config.ts` | 改 | 新增 `preview: { host:'127.0.0.1', port:5173, strictPort:true }`，让旧浏览器验证仍在 `5173` 这个熟悉地址（见 §6 决策 D1） |
| `docs/05-chrome60.md` | 改 | §1 通道表：纠正「`nomodule` 就够」的表述，写明它只区分 module 能力，61–79 必须靠语法探测 |
| `docs/plan-chrome60-compat.md` | 改（注解） | §3.1 加一段勘误，指向本文件 |
| `docs/02-layout.md` | 改（可选） | 首屏里程碑表补「失败态」一行 |

**明确不动**：`src/**`（源码扫描 0 处 `?.`/`??`/`import.meta`，无需降级）、`resources/` 下的课程逻辑代码、`resources/_shared/polyfill-chrome60.js` 内容、现代产物本身的 esbuild target（仍 `chrome80`）。

---

## 4. 分步执行方案

### 第 1 步 · dist 分流改成「语法能力探测」

在 `build-chrome60-legacy.mjs` 里，把原来的 3 条标签替换为一段引导器（放在原 module 标签的位置、`</body>` 之前）：

```html
<script>
/* Chrome 60/61 不认 ?. —— 这段本身必须是 ES5，且只在解析期运行。
   支持 ?. → 现代 module 包；不支持 → 先垫片再 legacy IIFE。两份永不重复下载。 */
(function () {
  var m = '…/assets/index-<hash>.js',
      l = '…/assets/index-<hash>.legacy.js',
      p = '/resources/_shared/polyfill-chrome60.js',
      ok = false;
  try { new Function('var o={x:1};return o?.x'); ok = true; } catch (e) { ok = false; }
  if (ok) document.write('<script type="module" src="' + m + '"><\/script>');
  else {
    document.write('<script src="' + p + '"><\/script>');
    document.write('<script src="' + l + '"><\/script>');
  }
})();
</script>
```

要点：
- 用 `document.write`（解析期同步插入）而不是 `createElement`，保住「解析即发现、立即下载」的顺序语义，也让垫片与 legacy 的**执行顺序天然有保证**（动态脚本默认 async，需要手工 `async=false` 才有序，反而更脆）。
- 探测表达式放在**字符串**里给 `new Function`，Chrome 60 可以照常解析这段 ES5（`?.` 只是字符串内容）。
- 两条分支互斥，每台机器仍然只下载自己那一份 —— 与项目「资源只加载一次」的既有约束一致。
- `nomodule` 通道整体移除；既然判据换成能力探测，`nomodule` 反而会成为「61–79 被二次误判」的隐患。
- 保留脚本末尾已有的 `scanJs()` 断言；追加一条断言：改写后的 `dist/index.html` 里**不允许再出现 `nomodule`**、也不允许出现静态 `type="module"` 入口标签。

### 第 2 步 · 首屏失败态（把「卡住」变成「说清楚」）

`index.html` 的进度引擎里增加一个 `fail(reason)` 出口，并挂两处捕获：

1. `window.addEventListener('error', …)`：捕获入口脚本的 `SyntaxError`（61 上实测会抛 `Uncaught SyntaxError`），当 `e.target` 是 script 或异常来源是本域脚本时触发；
2. 引导器在插入脚本前上报 `mark('entry')`（可选），超时阈值从 18s 不再变化。

失败态呈现：沿用现有 `.boot__retry` 行，文案由「加载超时」改为分级——
- 脚本解析/加载失败 → 「当前浏览器版本过低，主程序无法运行 · 重新加载」
- 单纯超时 → 保留原「加载超时 · 重新加载」

约束：`fail()` 一旦触发即 `finished = true` 并 `stop()` 定时器，数字不再假装前进；不得新增色值（`.boot__retry` 已用 `--boot-dim`/`--boot-track`/`--boot-accent` 镜像令牌，改文案不动样式，`check-boot-tokens.mjs` 自然通过）。

### 第 3 步 · 课件页垫片换成能力探测

新增 `resources/_shared/polyfill-chrome60-loader.js`：

```js
/* 只在缺 API 的浏览器（Chrome ≤79）同步拉垫片；现代浏览器只花 ~300 B。
   必须由解析期脚本调用 document.write，页面里所有 <script> 都在它之后。 */
(function () {
  if (typeof Object.fromEntries === 'function' && typeof window.ResizeObserver === 'function') return;
  document.write('<script src="' + (window.__POLYFILL_URL__ || '../../_shared/polyfill-chrome60.js') + '"><\/script>');
})();
```

- 相对路径随页面层级不同（`../../_shared/` vs `../../../_shared/`），替换时按原 `nomodule` 标签的 `src` 原样搬进 `data-src`，由 loader 读取 → 避免路径猜错。
- 60 个页面**只改这一行**，不动其它任何标签、文案、结构。
- 幂等：垫片全是能力检测，即使被重复引入也无副作用。

### 第 4 步 · preview 端口对齐

`vite.config.ts` 增加：

```ts
preview: { host: '127.0.0.1', port: 5173, strictPort: true },
```

之后旧浏览器验证路径固定为：`npm run build && npm run preview` → 打开 `http://127.0.0.1:5173`（与现在的习惯地址一致）。dev 与 preview 抢同一端口，测试时先停 dev（写进 `docs/05-chrome60.md` 的自测章节）。

### 第 5 步 · 文档勘误

`docs/05-chrome60.md` §1 表格「HTML 加载」行改为：

> `type="module"` + **语法能力探测**分流；`nomodule` 只区分「支不支持 module（61）」，**不能**区分「支不支持 `?.`（80）」，61–79 会被它误送进现代包。

`docs/plan-chrome60-compat.md` §3.1 追加勘误注解，指向本文件。

---

## 5. 验收方式

工程任务 → 可复现 + 可断言，不靠肉眼。

### 5.1 构建

```
npm run build
```
必须全绿，并逐项确认：
- `dist/index.html` 里存在引导器；**不存在** `nomodule`、**不存在**静态 `type="module"` 入口标签；
- `legacy.js` 与 `polyfill-chrome60.js` 都在 `dist/` 里；
- `scanJs(legacy)` 仍 0 命中；`check-boot-tokens` 通过。

### 5.2 旧浏览器（Chrome 61，CDP 实测）

```
chrome.exe --remote-debugging-port=9223 --no-sandbox --user-data-dir=<临时目录> http://127.0.0.1:5173/
```
> `--no-sandbox` 是必需项：无它时渲染进程直接 `Inspector.targetCrashed`，`/json/list` 永远空；headless 模式同样会崩，必须用有窗口模式。

断言（`Runtime.evaluate` + `performance.getEntriesByType('resource')`）：

| 项 | 期望 |
|---|---|
| `window.__boot.__state()` | `finished: true`、`cur: 100` |
| `#boot` | 已被移除，或存在且 `className` 含 `boot--off` |
| `#root` 子节点数 | ≥ 1 |
| 控制台 `SyntaxError` | 0 条 |
| 资源清单 | **只**出现 `index-*.legacy.js` + `polyfill-chrome60.js` 中的一个或两个；**不得**出现 `index-<hash>.js`（现代包） |
| 主题/布局 | 侧栏、内容区、标签栏可见；切一次主题无白闪 |

### 5.3 现代浏览器（回归，不能吃亏）

同一套断言在现代 Chromium/Edge 上跑一遍，期望相反：资源清单里**只有** `index-<hash>.js`，无 legacy、无 polyfill；进度 100%，`#root` 有内容。

### 5.4 课件抽样（Chrome 61）

`npm run preview` 后直开 3 个代表页，各断言「无 `SyntaxError` + 关键能力就位」：

| 页面 | 考察点 |
|---|---|
| `resources/01-computer-basics/ascii/` | 垫片是否生效（`Object.fromEntries` 为 function） |
| `resources/01-computer-basics/hardware/` | `ResizeObserver`（原本无守卫，61 上曾必崩） |
| `resources/07-data-analysis/dataanalysis/` | `?.` 已降级的脚本能否跑起来 |

### 5.5 失败态

临时把 `dist/index.html` 的入口文件名改错（改完还原）→ 期望 **1 秒内**出现「当前浏览器版本过低 / 主程序无法运行」+ 重试按钮，而不是停在 21% 干等。

---

## 6. 假设与决策

| # | 议题 | 决策 | 依据 |
|---|---|---|---|
| D1 | dev(5173) 要不要支持 Chrome 61 | **不支持**。dev 保持现代浏览器专用；旧浏览器走 `build + preview`，并把 preview 端口设成 5173 | Chrome 61 缺 `import.meta`（64 起），Vite dev 的每个模块都带它 —— 这是解析期错误，无法垫片；要覆盖就得自建 dev 客户端替身 + 全局改写 `import.meta`，维护成本远高于收益 |
| D2 | 分流判据 | 换成 `new Function('…a?.x')` 语法能力探测，`document.write` 分两条通道 | 实测 61 支持 module 但不支持 `?.`；只有「按真正缺失的能力探测」才不会误判。`new Function` 的 SyntaxError 可被 `try/catch` 捕获（已实测） |
| D3 | 课件垫片引入方式 | 新增 12 行 loader，缺 API 才拉垫片 | 直接去掉 `nomodule` 最省事，但会让**所有**现代浏览器每开一个课件多下 10 KB 永不需要的垫片；loader 只多 ~300 B |
| D4 | 是否保留 `nomodule` 作为双保险 | 不保留 | 保留会导致 60 上 legacy 被执行两次（loader + nomodule），需额外 guard；且 61–79 仍会被 `nomodule` 二次误判，与其留坑不如单一入口 |
| D5 | 是否新增常驻验证脚本 | 不加 | 执行阶段用 CDP 跑一次并留下证据即可；常驻脚本会变成需要维护的第二套构建（避免过度验证） |
| D6 | 现代产物 target | 维持 `chrome80` | 现代浏览器拿到的代码零变化 |
| D7 | 源码是否需要降级 | 不需要 | `src/**` 扫描：`?.`/`??`/`import.meta` 均 0 处，现代包里的 `??` 来自 React 运行时（预打包按 chrome80 保留），legacy 包已被 esbuild 降级 |

**待你拍板的三个分叉**（计划书按推荐项写的，改选会在执行时同步调整）：

- **A. dev 5173**：①按推荐 = 旧浏览器只走 preview（同端口）／②必须让 dev 在 61 下可用（需自建 dev 降级管线，工作量 ×3 以上）。
- **B. 分流实现**：①按推荐 = 动态引导器（零浪费，现代路径需回归验证一次）／②保留静态 `type="module"` + 另加 61–79 补丁（现代路径零改动，但 61–79 会白下 233 KB 现代包）。
- **C. 课件垫片**：①按推荐 = 12 行 loader（现代浏览器多 ~300 B）／②直接删 `nomodule`（最省事，现代浏览器每页多下 10 KB）。

---

## 7. 风险点与注意事项

1. **本机没有 Chrome 60 二进制**，只能实测 61。好在 60/61 在本次判据上完全同质（都缺 `?.`、`import.meta`），探测分支逻辑一致；60 侧结论按「61 同分支」推定，不宣称实测。
2. **Chrome 61 的启动姿势**：必须 `--no-sandbox` 且**有窗口**；headless 下渲染进程崩溃、CDP `/json/list` 永远为空。另：`Target.getTargets` 在该版本返回空数组，要用 HTTP `/json/list`。
3. **`document.write` 的适用边界**：只能在**解析期**的同步脚本里用。第 1、3 步的引导器/loader 都不能被改成 `defer`/`async`/外部脚本，否则会写坏文档。计划里会在两处代码上方注明。
4. **首屏令牌镜像**：动 `index.html` 的 boot 样式会触发 `scripts/check-boot-tokens.mjs` 强校验；本次只改文案与新增出口，不动颜色，但仍要跑一次 build 确认。
5. **课件页 60 个里可能有 61 特有残留问题**：此前垫片在 61 上从未生效，等于这条通道第一次被打开。验收按抽样 3 页，其余风险如实披露，不承诺「60 个全绿」。
6. **`import()` 仍不可用**（63 起）：`src/` 内 0 处使用，但若将来引入动态 import，需要回到本条重新评估。
7. **`viewport-fit=cover` 在 61 上会打一条忽略警告** —— 无害，不处理（去掉会让现代手机的刘海适配失效）。
8. **端口互斥**：`preview` 与 `dev` 都占 5173，`strictPort: true` 时第二个会直接失败而不是偷偷换端口，这是有意的（避免「以为连的是 A 实际连的是 B」）。

---

## 8. 参考资料（本轮实测与仓库内依据）

| 类型 | 位置 / 证据 |
|---|---|
| 实测快照 | dev：`{"cur":21,"target":8,"text":"21%","finished":false}`；dist：`{"cur":54,"target":22}`；强制 legacy：`{"cur":100,"finished":true}` |
| 实测异常 | `SyntaxError: Unexpected token .` @ `/@vite/client`、`/src/main.tsx`；`SyntaxError: Unexpected token {` @ `assets/index-CZtusXx1.js` |
| 进度引擎 | `index.html:278-449`（`MILE = { shown:8, styled:22, module:58, commit:82, paint:96, done:100 }`，`nextMilestone` 封顶 = 下一里程碑 − 1 → 21/57） |
| 里程碑上报方 | `src/main.tsx:19-67` |
| 分流生成器 | `scripts/build-chrome60-legacy.mjs:98-106` |
| 静态扫描器 | `scripts/check-chrome60.mjs`、`scripts/check-boot-tokens.mjs` |
| 垫片 | `resources/_shared/polyfill-chrome60.js:1-21`（覆盖面清单） |
| 课件页引入点 | `resources/01-computer-basics/ascii/index.html`（`<script nomodule src="../../_shared/polyfill-chrome60.js">`） |
| 既有设计文档 | `docs/05-chrome60.md` §1、`docs/plan-chrome60-compat.md` §3.1、`docs/02-layout.md`（首屏里程碑表） |
| 版本依据 | 可选链 / `??` = Chrome 80；`import.meta` = Chrome 64；`import()` = Chrome 63；`nomodule` = Chrome 61（与 module 同批） |

---

## 9. 执行记录（完成后回填）

| 项 | 落地物 | 验证 |
|---|---|---|
| dev 端 legacy 通道 | `build/legacy-dev-plugin.ts`（`apply: 'serve'`）+ `vite.config.ts` 接入 | Chrome 61 开 5173：首屏 `cur=100 finished=true`、`#boot` 已移除、3 个 style 注入、**0 异常**；现代 Edge 同页 `legacy=false`、HMR 客户端正常、**0 异常** |
| dist 分流改为能力探测 | `scripts/build-chrome60-legacy.mjs`（引导器 + 反向断言） | Chrome 61 开 preview：只请求 `polyfill-chrome60.js` + `index-*.legacy.js`；Edge 只请求 `index-*.js`；两端 0 异常 |
| 首屏失败态 | `index.html` 新增 `fail()` + `error` 捕获（分「版本过低 / 加载失败 / 超时」三档文案） | 把 legacy 地址临时改成现代包 → Chrome 61 显示「当前浏览器版本过低，主程序无法运行」且停表，不再卡在 21% |
| 课件垫片 | 新增 `resources/_shared/polyfill-chrome60-loader.js`；60 个课件页换成 loader；`inject-polyfill-chrome60.mjs` 同步 | Chrome 61 开 `ascii` / `hardware`：`Object.fromEntries / ResizeObserver / Array.at / globalThis` 全部就位，0 异常 |
| 静态把关 | — | `npm run build`（含 `tsc --noEmit`、令牌镜像校验、legacy 语法断言）全绿；`npm run check:chrome60` → `PASS fatal=0 css-harmful=0` |

遗留：Chrome 60 本身没有二进制，无法直接实测（与 61 同分支，判据一致）；legacy dev 通道无 HMR，改完需手动刷新。
