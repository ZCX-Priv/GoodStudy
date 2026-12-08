# 计划 · 修复 CyberChef 在 Chrome 80 / Win7 上的加载崩溃

> 状态：已执行 · 2026-12-08 复盘见 §十一（Serialise 全族操作曾静默失效，已修复）
> 目标仓库：`C:\Users\赵晨旭\Desktop\GoodStudy`
> 关联：`docs/05-chrome80.md`、`docs/10-cryptography.md`、`docs/plan-cyberchef-offline-i18n.md`

## 一、任务摘要

Chrome 80 打开 CyberChef 课件时报 `CyberChef encountered an error while loading.` + `Uncaught SyntaxError: Unexpected token '='`。本轮已把报错定位到**字符级**：

CyberChef v11.7.0 的 `assets/main.js` 把 6 个 Worker 的源码以**字符串内联**在 bundle 里，运行时用 `new Blob([源码])` 造 worker。其中 ChefWorker 源码第 2 行第 **605,136** 个字符是 YAML 库的 `t.overridable??=new Set`（ES2021 逻辑赋值，Chrome 85 才有）；Chrome 报的 `Column: 605139` 正是 `=` 的 1-based 列号（605136 + 3）。Blob worker 解析失败 → CyberChef 停在加载页。

目标：在不改 CyberChef 任何功能、界面与体积结构的前提下让它重新跑起来，并把「以后换版本怎么再验一遍」固化成可重跑脚本。

三条硬约束：

1. **Chrome 80 / Win7 能跑**（`docs/05-chrome80.md` 第一铁律）；
2. **不削减功能**：22 个按需模块、OCR、5 个 Worker 全保留，界面保持官方原貌；
3. **改动面收在 CyberChef 目录 + 配套脚本/文档**，不碰 `src/`、`build/`、`vite.config.ts`。

## 二、根因

| 报错字段 | 本轮实测对应 |
|---|---|
| `Filename: blob:http://localhost:5173/…` | `main.js` 的 `Inline worker` 分支：`new Blob([workerSource])` → `URL.createObjectURL` → `new Worker(blobUrl)` |
| `Line: 2 / Column: 605139` | ChefWorker 内联源码第 2 行第 605,136 字符 `t.overridable??=new Set`；`=` 的 1-based 列号 = 605,139 |
| `Unexpected token '='` | `??=` 在 Chrome 80 未实现（Chrome 85 起），解析器把 `=` 当意外 token |

因果链：`index.html` → `assets/main.js`（主线程部分语法全兼容，能正常解析）→ 启动即 `new ChefWorker()` → 内联字符串造 Blob → Chrome 80 解析 Blob 抛 `SyntaxError` → `index.html` 里的 `window.addEventListener("error", loadingErrorHandler)` 接管，把加载页换成错误页。

## 三、现状分析（均为本轮实测）

### 3.1 全量语法体检

判定方法：对每个文件分别跑 esbuild `transform(target='esnext')` 与 `transform(target='chrome80')`（均不压缩）并比对输出，不一致即「含 Chrome 80 不支持的语法」；再逐个看首个差异点确认语法真实存在。

| 文件 | 大小 | Chrome 80 缺失语法 | 触发时机 | 必须处理 |
|---|---|---|---|---|
| `assets/main.js` 主线程部分 | 13.06 MB | 无 | — | 否 |
| ↳ 内联 ChefWorker | 4.78 MB | `??=` × 1 | 启动即触发 | **是（本次报错）** |
| ↳ 内联 Zip/Dish/Input/Loader Worker | 0.28 / 1.18 / 0.17 / 0.02 MB | 无 | — | 否 |
| `modules/Code.js` | 2.59 MB | `??=`×5 `||=`×5 `&&=`×5 | 用 JS 解析类操作 | 是 |
| `modules/Crypto.js` | 2.08 MB | `??=`×12 | 用加解密类操作 | 是 |
| `modules/Hashing.js` | 0.97 MB | `||=`×1 | 用哈希类操作 | 是 |
| `modules/Serialise.js` | 0.64 MB | `??=`×20、`this.#`×240、`static {}`×1 | 用序列化类操作 | 是 |
| `assets/tesseract/tesseract-core.wasm.js` | 4.47 MB | `??=`×6 `||=`×1 `&&=`×1 | 用 OCR 操作 | 是 |
| `modules/Image.js`、`modules/PGP.js` | 1.55 / 1.83 MB | 无（只有 `?.`/`??`） | — | 否 |
| 其余 20 个 JS（含 4 个 worker） | — | 无 | — | 否 |

> `Image.js` / `PGP.js` 在 esbuild 双 target 对比里也有差异，但差异只是 esbuild **保守地**把 `?.` 展开成三元。Chrome 80 本身支持 `?.`（V8 8.0），不需要改。这条判断把改动面从 7 个文件缩到 5 个。

### 3.2 运行时 API 体检（语法过了 ≠ 跑得通）

| API | 最低 Chrome | 出现位置 | 结论 |
|---|---|---|---|
| `Object.hasOwn` | 93 | `main.js`×1（protobuf `assertPlainObject`）、ChefWorker×1、`Code.js`×17、`Hashing.js`×1、`Serialise.js`×1 | Chrome 80 调用即 TypeError |
| `String.prototype.replaceAll` | 85 | `Code.js`×20（`@parent`/`@property` 预处理）、`Image.js`×1 | 同上 |
| `.at(` | 92 | `Code.js`×7、`Crypto.js`×20、`Ciphers.js`×20 | **误报**：全是 forge `ByteBuffer.at()` 与 source-map `ArraySet.at()` 的自定义方法，不是内置 |
| `WeakRef` | 84 | `main.js`×10、ChefWorker×3、各模块 3–7 | **安全**：全是 `typeof WeakRef` 特性检测 |
| `Promise.any` / `structuredClone` | 85 / 98 | 0 处 | — |

### 3.3 CSS 与其它

`assets/main.css`（664 KB）无 `:is()`、`:where()`、`aspect-ratio`、`clamp()`、flex `gap`、`inset:`；仅 1 处 `backdrop-filter`（Win7 无 GPU 合成会掉帧，不阻断）。`i18n/i18n.js`、`i18n/theme-bridge.js` 已是 ES5；`index.html` 三段内联脚本是 ES5。

### 3.4 与既有改造的关系

`.cache/cyberchef-backup/main.js`（13,695,062 B）是上游原始副本；仓库内的 `main.js`（13,694,864 B）是「banner 清理」之后的版本。**降级必须基于仓库现状**，不能用备份覆盖，否则丢掉上一轮改造。

## 四、涉及文件

| 动作 | 路径 |
|---|---|
| 改 | `resources/03-cryptography/CyberChef/assets/main.js`（只动内联 worker 字符串） |
| 改 | `resources/03-cryptography/CyberChef/modules/{Code,Crypto,Hashing,Serialise}.js` |
| 改 | `resources/03-cryptography/CyberChef/assets/tesseract/tesseract-core.wasm.js` |
| 改 | `resources/03-cryptography/CyberChef/index.html`（插 1 行 `<script>`） |
| 新 | `resources/03-cryptography/CyberChef/i18n/compat.js`（ES5 polyfill，约 1 KB） |
| 新 | `scripts/downgrade-cyberchef-chrome80.mjs`（幂等降级 + 自检） |
| 改 | `docs/10-cryptography.md`（新增「Chrome 80 降级流水线」一节） |
| 改 | `docs/05-chrome80.md`（新增一条：第三方 bundle 必须过降级流水线） |
| 备份 | `.cache/cyberchef-chrome80-backup/<时间戳>/` |

不改：`src/`、`build/resources-plugin.ts`（dev 中间件 `staticMiddleware` 直接读磁盘，落盘刷新即生效）、`vite.config.ts`、`item.json`、`i18n/zh.json`。

## 五、分步执行方案

### 步骤 0 · 备份
把 8 个待改文件按相对路径复制到 `.cache/cyberchef-chrome80-backup/<ISO 时间戳>/`。为什么：13 MB 级产物 + 手工改字符串，出错要能秒回滚。

### 步骤 1 · 写 `scripts/downgrade-cyberchef-chrome80.mjs`（幂等、可重复跑）

- **定位内联 worker**：以 `/*! For license information please see <Name>.js.LICENSE.txt */` 为锚点，向左找字符串字面量起始引号，向右按转义规则扫到结束引号，用 `Function("return (" + literal + ")")()` 还原源码。共 6 段（`main` 自身那段跳过，取 5 个 worker）。
- **降级 worker 源码**：整段交给 `esbuild.transform(target=['chrome80'], minify:false)`，回填前断言黑名单（`??=`/`||=`/`&&=`/`this.#`/`static {`）为空。为什么整段而不是只改那一处 `??=`：一次覆盖 worker 里所有潜在语法风险，且 esbuild 对 `?.` 的展开语义等价，不需要人工逐个确认；worker 是 classic worker（`importScripts` 可用），transform 只降语法、不改 IIFE 结构。
- **注入 polyfill**：在 5 段 worker 源码开头插入 `i18n/compat` 同款 ES5 polyfill（`Object.hasOwn` / `String.prototype.replaceAll` / `Array.prototype.at` / `String.prototype.at`），带 `if (!…)` 守卫、幂等。ChefWorker/DishWorker/ZipWorker/InputWorker 都走 `importScripts` 加载 modules，必须覆盖；LoaderWorker 无 `importScripts`，为一致性一并注入。
- **回填**：新源码用 `JSON.stringify` 序列化成双引号字面量（与 `new Blob([source])` 语义等价），替换原字面量。
- **降级独立文件**：`modules/{Code,Crypto,Hashing,Serialise}.js` 与 `assets/tesseract/tesseract-core.wasm.js` 逐个 `transformSync(target=['chrome80'], minifyWhitespace:true, minifyIdentifiers:false, minifySyntax:false, legalComments:'inline')`，落盘替换。
  - 为什么是 `minifyWhitespace` 而不是完整 minify：完整 minify 会把顶层 helper（`__defProp` 等）重命名成随机短名，而 modules 是 `importScripts` 进**同一个 worker 全局作用域**，不同文件撞名会互相覆盖；`minifyWhitespace` 保留固定 helper 名，同名同义，安全。实测体积增量：Serialise 657→718 KB、Code 2654→2935 KB、Crypto 2135→2280 KB、Hashing 990→1067 KB、tesseract 4577→4583 KB，合计 **+0.57 MB**。
- **幂等标记**：产物首行写 `/*! goodstudy:chrome80-downgraded */`，脚本检测到即跳过。为什么必须：实测 `Serialise.js` 连续 transform 两次结果不同（非幂等），不能靠"再跑一次"收敛。
- **自检**：脚本结束前跑第六节的静态检查，任一项不通过即非零退出。

### 步骤 2 · 新增 `i18n/compat.js`（主线程 polyfill）
约 1 KB ES5，只补 4 个 API，全部带守卫；同一段代码以字符串副本注入 worker。为什么不用点改源码：`Object.hasOwn`/`replaceAll` 在压缩代码里散布 40+ 处，逐个改的风险远大于补 1 KB 兜底。

### 步骤 3 · `index.html` 注入
在 `<script defer src=assets/main.js>` **之前**插 `<script defer src=i18n/compat.js></script>`。`defer` 保证顺序执行且不阻塞解析；放在 main.js 之前是硬要求（main.js 启动即可能调 `Object.hasOwn`）。

### 步骤 4 · 静态验证
见第六节，跑完再进冒烟。

### 步骤 5 · 动态冒烟（dev server）
`npm run dev` → 打开 `http://127.0.0.1:5173/resources/03-cryptography/CyberChef/index.html`：

1. 无错误页，preloader 正常退场；
2. `From Base64` → `To Hex`（触发 Encodings 模块，验证 `importScripts` 链路）；
3. 逐个点开本次降级的四个模块：Code（`Javascript Parser`）、Crypto（`AES Encrypt`）、Hashing（`MD5`）、Serialise（`To MessagePack`）；
4. OCR（`Optical Character Recognition`）跑一次，验证 `tesseract-core.wasm.js`；
5. 中英切换与昼夜主题仍正常（i18n / theme-bridge 未被破坏）。

现代 Chrome 上这 5 项本来通，所以这轮是**回归**（证明没改坏）；Chrome 80 的真正确认见第六节。

### 步骤 6 · 文档
- `docs/10-cryptography.md`：§1「离线化」后补「Chrome 80 降级流水线」——5 个改动点、脚本用法、验证命令、「升级 CyberChef 必须重跑」。
- `docs/05-chrome80.md`：§2 后补一条 —— 引入第三方 bundle 必须过该脚本，因为**字符串内的代码不会被任何构建工具降级**。

## 六、验收方式

| 项 | 方法 | 通过标准 |
|---|---|---|
| 语法级 | 脚本内置「字符串/注释/正则感知」扫描器，扫 `??=` `||=` `&&=` `this.#` `static {` | 29 个 JS + 5 段 worker 源码 0 命中 |
| 语法级（参考） | 产物再跑一次 `transform(target='chrome80')`（不压缩） | 输出与输入一致。注意 `Serialise.js` 因私有字段降级**本就非幂等**，此项只作观察不作门禁 |
| 结构级 | 5 个 modules 仍以 `/*! For license…*/` 开头、`})();` 结尾；`main.js` 仍 2 行且首行 license；5 段 worker 源码仍能被 `new Function()` 解析 | 全部通过 |
| 体积 | 与备份比对 | 总增量 ≤ 1 MB |
| 回归 | 步骤 5 的 5 项冒烟 | 无报错、输出正确 |
| Chrome 80 | 见下 | 无 `Unexpected token '='`，界面完整、5 项冒烟通过 |

Chrome 80 真机验证两条路：

- **A（零下载，默认）**：本机无 Chrome 80 二进制。用「语法集等价」证明 —— 扫描器 0 命中 + esbuild 幂等，说明产物不含 Chrome 80 之外的语法；API 层由 polyfill 兜底。缺的是真实浏览器行为的最终确认。
- **B（最可信，需联网）**：下载便携版 Chrome 80（约 130 MB，解压即用）做真机回归。需要你点头才下载。

## 七、假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 不重新构建 CyberChef，只做产物后处理 | 仓库没有 CyberChef 源码与构建链（`package.json` 仅 react/vite）；重新构建等于重做 i18n、主题、banner 全部改造 |
| 2 | 只改真不兼容的 5 个文件；`Image.js`/`PGP.js` 不动 | 二者差异仅来自 esbuild 保守降级 `?.`，而 Chrome 80 支持 `?.`（V8 8.0，`docs/05-chrome80.md` 已列为可用） |
| 3 | 运行时 API 用 polyfill，不改调用点 | 40+ 处散布压缩代码，点改风险高；1 KB polyfill 零侵入 |
| 4 | polyfill 同时注入主线程与所有 worker | modules 通过 `importScripts` 进入 ChefWorker，两处上下文都要有 |
| 5 | 降级用 `minifyWhitespace`（不重命名） | 避免顶层 helper 在共享 worker 全局作用域撞名 |
| 6 | 保留 `legalComments:'inline'` 与 LICENSE | Apache-2.0 合规 |
| 7 | 不改 `build/resources-plugin.ts` | dev 中间件直接读磁盘，落盘即生效，没必要引入构建期转换 |
| 8 | 不动宿主加载遮罩（1.2 s 兜底） | 与本次报错无关，属另一个性能话题 |

## 八、风险与注意事项

1. **改坏 worker 字符串 = CyberChef 直接打不开**。防线：改前备份 → 回填前 `new Function(src)` 解析校验 → 回填后立刻冒烟。
2. **`Serialise.js` 240 处私有字段降级成 WeakMap**：语义等价，但极端场景（私有方法 extract、`#x in obj`）行为可能不同；esbuild 0 warning，冒烟覆盖 `To/From MessagePack`、`To BSON`。
3. **`tesseract-core.wasm.js` 是 emscripten 产物**：虽只降语法，OCR 必须实测一次。
4. **体积**：预估 +0.57 MB（58 MB 基线，约 +1%）。
5. **重复运行脚本**会二次降级 → 靠首行标记跳过。
6. **构建**：`closeBundle()` 会把 `resources/` 整体拷进 `dist/`；之后跑 `npm run build` 时 `precompress.mjs` 会给新 `main.js` 重生成 `.gz`（>512 KB 不产 `.br`），无需手工处理。
7. **Win7 视觉遗留**：1 处 `backdrop-filter` 会掉帧，不在本次范围。

## 九、不在本次范围

- CyberChef 首屏遮罩时长（宿主 1.2 s 兜底 + 58 MB 资源）—— 性能话题，另开。
- `assets/main.css` 的任何视觉调整（官方原貌不动）。
- 把降级能力下沉成通用构建插件（YAGNI）。

## 十、参考资料

- 证据：`resources/03-cryptography/CyberChef/assets/main.js` 第 2 行、ChefWorker 内联串第 2 行 offset 605,136
- `docs/05-chrome80.md` §2 JS 禁用清单（逻辑赋值 85 / `at()` 92 / `hasOwn` 93 / `replaceAll` 85）
- `docs/10-cryptography.md` §1 离线化（v11.7.0 来源与体积）
- `docs/plan-cyberchef-offline-i18n.md`（上一轮落地计划）
- esbuild 0.21.5（`node_modules/esbuild`，vite 5.4.21 自带，无需新增依赖）

## 十一、复盘（2026-12-08）：Serialise 全族操作静默失效

本计划的降级流水线把 CyberChef 从「打不开」修成了「能打开」，但**只验语法没验运行**，漏掉了一个后果更隐蔽的 bug。复盘记录如下（详细证据见 `plan-cyberchef-serialise-repair.md`）。

### 11.1 错在哪

`rewriteStaticPrivateFields()` 里这一行：

```js
const rewritten = body.replace(reField, '__gs_' + field);
```

terser 压缩后的声明是 `class ll{static#t=new Map;…}`——`static` 和 `#` 紧邻（合法），所以把 `#t` 替换成 `__gs_t` 会得到 `static__gs_t`，等于声明了一个名叫 `static__gs_t` 的**实例字段**。而引用处被正确改成了 `ll.__gs_t` / `this.__gs_t`，于是全是 `undefined`。

### 11.2 为什么两道关卡都没拦住

| 关卡 | 当时做了什么 | 为什么放过 |
|---|---|---|
| 语法扫描 | 扫 `??=` / `#private` / `static {}` | `static__gs_t` 是**合法的标识符**，语法集完全合规 |
| 结构自检 | `new Function(downgraded)` | 只能证明「能解析」，不能证明「能执行」 |

### 11.3 用户看到的现象，以及它为什么像「全部功能都挂了」

- CyberChef 的错误是 `Uncaught (in promise)`，**UI 不弹任何提示**，输出区停在旧内容 → 肉眼看就是「点了没反应」；
- `ChefWorker.loadRequiredModules` 是 `forEach + importScripts` 同步循环，且**不在 `_runRecipe` 的 try 块内**：一旦循环到 Serialise 抛错，后面模块全部不加载，整个 recipe 静默失败；
- Serialise 是「数据格式」大类的主力（CBOR / BSON / MessagePack / Avro…），连试几个都是它，「自动执行」还默认勾选，于是看起来彻底报废。

### 11.4 本轮的补丁

1. 声明处单独补空格：`static\s*#field` → `static __gs_field`，再做其余替换；
2. 新增守卫：同类体里若同时存在实例 `#field` 与 `static #field` 就报错停下（统一改名会让实例访问漂移）；
3. 兜底断言：改写后若出现 `static__gs_*` 粘连标识符直接抛错；
4. **新增运行时自检**：每个产物丢进 `vm` 沙箱真跑一遍，不绿不落盘。

### 11.5 教训（写给下一次）

**产物级改写必须过运行时自检，不能只过语法与解析。** 合法的 JS 和能跑的 JS 是两回事，而「能跑」只能用「跑过」来证明。
