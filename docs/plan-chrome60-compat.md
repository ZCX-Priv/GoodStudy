# 全线兼容 Chrome 60 改造计划

> 状态：待批准 · 2026-12-09
> 基线：当前 `chrome80` → 目标 `chrome60`（2017-07，V8 6.0）
> 硬约束（来自用户）：布局不乱、内容不丢、功能不报错、**现代浏览器必须继续跑现代代码，降级只在 Chrome 60 生效**

---

## 1. 任务摘要

把整个项目的最低浏览器基线从 Chrome 80 降到 Chrome 60，包括宿主壳层（React + Vite）与 `resources/` 下 60 个课件页面。

Chrome 60 与 80 的差距集中在四处，且**每一处都会导致白屏或整段脚本失效**：

| 差距 | Chrome 60 的行为 | 后果 |
|---|---|---|
| `<script type="module">`（61+） | 未知 `type` 当数据块，**整段不执行** | 宿主首屏卡在 boot 页 18 秒后显示"加载超时" |
| `?.` / `??`（80） | 解析期语法错误 | 整个 JS 文件作废 |
| 正则 Unicode 属性转义 `\p{…}`（64） | 解析期语法错误 | 整个 JS 文件作废 |
| BigInt 字面量 `16n`（67） | 解析期语法错误 | 整个 JS 文件作废 |

**核心策略不是"把项目降级一遍"**，而是两条线分开：

- **代码（JS）**：语法级不兼容没有别的出路，必须真正降级。降级后语义等价，现代浏览器跑同一份代码无损失。
- **表现（CSS）**：一律**渐进增强**——保留现代声明，在它前面补一条 Chrome 60 能懂的老写法。现代浏览器被后面的新声明覆盖，Chrome 60 用前面的老值。视觉零差异。
- **加载（HTML）**：宿主用 `module` / `nomodule` 双产物分流，每台机器只下载自己那一份。

---

## 2. 现状分析

### 2.1 宿主壳层（`src/` + `index.html`）

构建产物：单 JS 233 KB + 单 CSS 15 KB，无代码分割、无动态 import（利于降级）。

| 项 | 结论 | 依据 |
|---|---|---|
| `<script type="module" src="/src/main.tsx">` | **唯一白屏级问题** | `index.html:260`；构建后 `dist/index.html` 同样带 `type="module"` |
| `src/**/*.tsx` 语法 | 无 `?.`/`??`/`||=`/`.at()`/`Object.hasOwn` | 全量扫描 0 命中 |
| `ResizeObserver`（64） | `TabBar.tsx:167` 有 `typeof ResizeObserver === 'undefined'` 守卫 | 降级为"不跟随尺寸变化"，不报错 |
| `MediaQueryList.addEventListener`（84） | `useNarrowViewport.ts:36` 有 `addListener` 兜底 | 安全 |
| `scrollTo({behavior:'smooth'})`（61） | `TabBar.tsx` 自己算缓动，不用 smooth | 安全 |
| `:is()` / `:focus-visible` | 只出现在 `app.css` 注释里，实际用的是 `:focus` | 无需改 |
| `env(safe-area-inset-*)`（69） | 被忽略，padding 退化为 0 | 无害 |
| `::view-transition-*` / `startViewTransition` | 已有能力分支 `themeSweep.ts`，Legacy 路径本就为 Chrome 80 写的 | 安全 |

**结论：宿主只需解决"产物形态"一件事，源码风格不用动。**

### 2.2 课件侧（`resources/`）

60 个 HTML、100 个 JS、63 个 CSS。`build/resources-plugin.ts:337` 用 `fs.cpSync` 原样拷贝进 `dist/`，**零转译**。

#### 白屏级（解析期就死）

| 文件 | 问题 | 影响 |
|---|---|---|
| `01-computer-basics/hardware/index.html:73` | `<script src="assets/hardware.js" type="module">` | 3D 主板课件整页白屏 |
| `hardware/assets/hardware.js:11-15` | 5 条静态 ESM import（three/OrbitControls/GLTFLoader/RoomEnvironment/parts） | 随 bundle 消除 |
| `hardware/assets/vendor/three.module.js` | 1 处 `\p{…}` Unicode 属性转义（64） | 打成 bundle 后仍会报错，必须改成正则字符类 |
| `01-computer-basics/mdeditor/assets/marked.min.js` | `?.`×9、`.at()`、`trimStart/trimEnd`、`\p{P}\p{S}` 正则（64） | Markdown 预览死 |
| `07-data-analysis/dataanalysis/assets/dataanalysis.js` | 17 处 `?.` | 数据分析页主体交互死 |
| `04-assembly/8086game/assets/8086game.js` | `?.`×5、`catch {}`×2、`Object.fromEntries`、`matchAll` | 游戏页死 |
| `01-computer-basics/gui/assets/gui.js` | `?.`×1、`catch {}`×2 | 部分交互死 |
| `01-computer-basics/bytecode/assets/bytecode.js:439` | `event.dataTransfer?.types` | 拖拽死 |
| `03-cryptography/CyberChef/modules/*.js`（22 个） | `?.` / `??` / `async function*` / `for await` / 动态 `import()` | 按需模块加载失败 |
| `CyberChef/assets/main.js` | **实测 0 处** `?.`/`??`/BigInt | 主界面能启动 |
| `CyberChef/assets/tesseract/*`、`assets/forge/prime.worker.min.js` | `?.` / `??=` / BigInt | OCR、RSA 相关功能 |

> **CyberChef 的关键事实**：`ChefWorker.loadRequiredModules` 是同步 `forEach + importScripts` 且不在 `try` 内。一个模块解析失败会**阻断同一 recipe 后续所有模块**，现象是"点了没反应"——不是白屏，但用户会以为按钮坏了。

#### 运行期 API 缺失（可 polyfill）

| API | 最低版本 | 真用点 |
|---|---|---|
| `ResizeObserver` | 64 | `hardware.js:243`（**无守卫**，直接 TypeError）、`bytecode.js:527`（有守卫） |
| `Object.fromEntries` | 73 | `hardware.js:347`、`8086game.js:17` |
| `String.prototype.matchAll` | 73 | `8086game.js:192` |
| `Array.prototype.at` | 92 | `marked.min.js`、`three.module.js`（已有 `polyfill-at.js` 垫片，但只挂了 2 个页面） |
| `String.prototype.trimStart/trimEnd` | 66 | `marked.min.js` |
| `globalThis` | 71 | 3 处，全部有 `typeof globalThis !== 'undefined'` 守卫 → **安全，不处理** |
| `scrollIntoView({behavior:'smooth'})` | 61 | `courseware-kit.js:394`，退化为瞬时跳转 → 无害 |

#### CSS 特性缺失

| 特性 | 最低版本 | 真问题 | 处理方式 |
|---|---|---|---|
| **grid `gap` 简写** | 66 | **36 个 CSS**（ascii 26 处、numberbase 37、crypto 22…）→ 整条无效，网格间距变 0 | 追加 `grid-gap` 同值声明（57+ 可用） |
| `min()/max()/clamp()` | 79 | 6 文件 17 处（ascii/bytecode/cmdweb/gui/keyboard/numberbase）→ 声明被丢弃，容器可能溢出 | 前面补静态 px fallback |
| 逻辑属性 `margin-inline`/`padding-block` | 87 | ascii 4 处、numberbase 6 处 → `margin-inline:auto` 丢失则不居中 | 前面补物理属性 fallback |
| `text-wrap:pretty` / `overflow-wrap:anywhere` | 117 / 80 | 5 文件 28 处 → 断行略变 | 补 `word-break` / `word-wrap` fallback（轻微） |
| `appearance:none` 无前缀 | 84 | `numberbase.css:824,832` | 补 `-webkit-appearance` |
| `mask-image` 无前缀 | 120 | `ascii.css:160`、`numberbase.css:119` | 补 `-webkit-mask-image`（装饰纹理，轻微） |
| `display:contents` | 65 | CyberChef `main.css:16124` | 不动（Chrome 60 忽略，JSON 折叠视图略变） |
| `backdrop-filter` | 76 | CyberChef `main.css:4156` | 补实色 `background-color` fallback |
| flex `gap` | 84 | 只有 2 处且都是 `gap:0` | 不动 |
| `:is()` / `aspect-ratio` / `inset` | 88 / 88 / 87 | **0 真用**（命中项全在各文件头注释的禁用清单里） | 不动 |

#### 硬边界：BigInt 无法 polyfill

| 文件 | 用途 | 用户决策 |
|---|---|---|
| `03-cryptography/cryptoprac/assets/sm2-keygen.js` | SM2 椭圆曲线点乘（12 个字面量） | 降级为提示 |
| `03-cryptography/sm2keygen/assets/sm2keygen.js` | 同上，整页唯一脚本 | 降级为提示 |
| `CyberChef/modules/Crypto.js` | ASN.1/X.509 48 位时间戳（< 2^53，Number 安全） | 全量重降级 |
| `CyberChef/modules/Serialise.js` | CBOR/BSON int64（Number 会丢精度） | 全量重降级，接受精度损失 |

**解法（同时满足"现代浏览器正常用"）**：把所有 BigInt **字面量** `16n` 改写成 `BigInt(16)` 调用，语义完全等价，现代浏览器无任何变化；随后用 `typeof BigInt === 'function'` 做能力检测——Chrome 60 上进入降级分支（Number 运算或提示），现代浏览器走原路径。

### 2.3 现有降级流水线的两个坑

`scripts/downgrade-cyberchef-chrome80.mjs`（712 行，唯一在用的降级器）直接改 target 会出问题：

1. **`target:['chrome80']` 会保留 `?.` 与 `??`** —— Chrome 60 下必然解析失败。实测 `modules/Image.js` 有 `?.`×130、`??`×154；`Code.js` `?.`×22、`??`×46；`Serialise.js` `??`×50。
2. **扫描器只认 5 类 breaker**（`??=` / `||=` / `&&=` / `#private` / `static {}`），**不认识 `?.` 和 `??`** → 换成 chrome60 后会打印"命中 0 处 ✔"，属于**假绿**。
3. `modules/Image.js`、`PGP.js` 被**显式豁免降级**（理由写的是"只有 `?.` 和 `??`，Chrome 80 原生支持"）——这条理由在 chrome60 下彻底失效。

---

## 3. 核心策略

### 3.1 宿主：双产物 + `nomodule` 分流

```
dist/index.html
  ├─ <script type="module"  src="assets/index-<hash>.js">      ← 现代浏览器
  └─ <script nomodule       src="assets/index-<hash>.legacy.js"> ← Chrome 60
     <script nomodule       src="resources/_shared/polyfill-chrome60.js">
```

- 现代浏览器：不认 `nomodule` → 跳过；执行 `type="module"` → **跑现代产物，零降级**
- Chrome 60：不认 `type="module"` → 当数据块跳过；`nomodule` 是未知属性 → **正常执行 legacy 产物**
- 每台机器只下载自己那一份，不产生重复加载

`vite.config.ts` 的 `target: 'chrome80'` **保持不动**——现代产物就该是 chrome80 级别；chrome60 版本由构建后处理单独生成。

> **⚠️ 勘误（2026-12-10，实测推翻）**：上面这套 `nomodule` 双通道**只对 Chrome 60 成立**，61–79 会被误判。`nomodule` 自 Chrome 61 就已被识别（与 module 同批上线），所以 61–79 会**跳过 legacy、执行 chrome80 现代包**，而它们不支持 `?.` → 解析期就死。实测 Chrome 61：dist 首屏停在 54%、向 57% 封顶；dev(5173) 卡在 21%。
>
> 现方案：分流判据改成**目标语法能力探测**（`new Function('…o?.x')`），`nomodule` 通道已整体移除；dev 端另有一条 `?legacy=1` 通道（见 `build/legacy-dev-plugin.ts`）。
> 执行细节与实测证据见 [`plan-chrome61-boot-routing.md`](./plan-chrome61-boot-routing.md)，现行规则见 [`05-chrome60.md`](./05-chrome60.md) §4。

### 3.2 课件：能力检测式降级，不做版本判断

- 语法降级无法分流（一个文件只有一份），但**语法降级语义等价**，现代浏览器跑降级后的代码没有任何行为差异，只有微乎其微的体积/优化损失。
- 表现层一律**渐进增强 fallback**（老写法在前、新写法在后），现代浏览器自动用新值。
- 功能层一律**能力检测**（`typeof BigInt === 'function'`、`'ResizeObserver' in window`），不写 `navigator.userAgent` 判断。

### 3.3 polyfill 只在 Chrome 60 下载

`resources/_shared/polyfill-chrome60.js` 统一用 `<script nomodule>` 引入：

- 现代浏览器：`nomodule` 脚本**不会下载**
- Chrome 60：正常下载执行，且在页面脚本之前

### 3.4 渐进式兼容矩阵（Chrome 60 → 最新）

一份代码覆盖全版本，四条通道各管一段：

| 层 | 机制 | Chrome 60 行为 | 最新 Chrome 行为 | 能否 polyfill |
|---|---|---|---|---|
| **运行时 API**<br>`ResizeObserver`、`Object.fromEntries`、`Promise.finally`… | 能力检测垫片，`if (!('x' in window))` 才定义 | 补上缺失的 | **全部守卫跳过，零开销**；且 `nomodule` 让文件根本不下载 | ✅ 能 |
| **语法**<br>`?.` `??` class 字段 `async generator` | 构建期转译到 `chrome60` 语法集 | 能解析执行 | 跑转译版，语义等价 | ❌ 不能：语法错误发生在**解析期**，代码没有机会执行到 polyfill |
| **CSS 特性**<br>grid `gap`、`clamp()`、逻辑属性 | 渐进增强：老声明在前，新声明在后 | 用老声明 | 用新声明（浏览器自动覆盖） | ❌ 不能：CSS 没有运行时补丁机制 |
| **HTML 加载** | `type="module"` + `nomodule` 分流 | 执行 `nomodule` | 执行 `type="module"` | — |
| **BigInt** | 字面量改 `BigInt()` 调用 + `typeof BigInt` 能力检测分流 | 走 Number / 提示分支 | 走原生 BigInt | ❌ 不能：任意精度整数的 `+` `>>` 运算符无法重载 |

**"现代浏览器不吃亏"的三条保证**：

1. **转译目标选 `chrome60`，不选 ES5**：现代浏览器拿到的代码里 `async/await`、`class`、模板字符串、解构、箭头函数、`Map/Set`、`Promise` 全部原样保留，只有 chrome60 真不认识的那几个语法点被改写。
2. **垫片全部原生优先**：每个 polyfill 都有 `if (!('x' in window))` 守卫，有原生实现就不覆盖——绝不出现"用 polyfill 顶替原生反而更慢"。
3. **垫片用 `nomodule` 引入**：现代浏览器不下载该文件。

**推论**：`scripts/check-chrome60.mjs` 的"必须 0 命中"只覆盖上表中标 ❌ 的三行（语法、CSS 有害项、BigInt 字面量）；运行时 API 那一行允许存在，由垫片兜住。

---

## 4. 涉及的文件与模块

### 新建

| 路径 | 用途 |
|---|---|
| `scripts/build-chrome60-legacy.mjs` | Vite 构建后：把 `dist/assets/index-*.js`（ESM）用 esbuild 重打成 IIFE/`chrome60`，改写 `dist/index.html` 注入 `nomodule` |
| `scripts/downgrade-chrome60.mjs` | 课件 JS 语法降级器（含 `?.`/`??`/`\p{…}`/BigInt 字面量扫描，失败即拒绝写盘） |
| `scripts/fix-css-chrome60.mjs` | 课件 CSS 渐进增强批处理（`grid-gap`、clamp fallback、逻辑属性 fallback、前缀补齐） |
| `scripts/check-chrome60.mjs` | 静态把关：扫 `dist/` + `resources/`，禁用项命中必须 0 |
| `resources/_shared/polyfill-chrome60.js` | Chrome 60 运行时垫片（能力检测式，现代浏览器不下载） |
| `docs/05-chrome60.md` | 由 `05-chrome60.md` 升级（基线改成 60，补 CSS 渐进增强写法约定） |

### 修改

| 路径 | 改动 |
|---|---|
| `package.json` | `build` 末尾追加 `build-chrome60-legacy.mjs`；新增 `check:chrome60` 脚本 |
| `vite.config.ts` | 仅改注释（说明现代产物 target 仍是 chrome80） |
| `index.html` | 源码不动，由构建后脚本改写 `dist/index.html` |
| `resources/_shared/courseware-kit.js` | 降级（含 `||=`、`structuredClone`） |
| `resources/_shared/courseware-kit.css` | CSS fallback（7 处 grid gap、clamp、逻辑属性） |
| 60 个 `resources/*/*/index.html` | `<head>` 内插 `polyfill-chrome60.js`（`nomodule`） |
| `resources/_shared/polyfill-at.js` | 并入统一垫片，或保留并保留加载 |
| `hardware/index.html` + `assets/hardware.js` | ESM → IIFE bundle，`type="module"` 去掉 |
| `mdeditor/assets/marked.min.js` | esbuild `chrome60` 重转译 + `\p{P}` 改字符类 |
| `dataanalysis.js` / `8086game.js` / `gui.js` / `bytecode.js` | esbuild `chrome60` 重转译 |
| `CyberChef/modules/*.js`（22 个）+ `assets/tesseract/*` + `assets/forge/prime.worker.min.js` | 全量重降级（含 BigInt 字面量改写） |
| `cryptoprac/assets/sm2-keygen.js`、`sm2keygen/assets/sm2keygen.js` | BigInt 字面量 → `BigInt()` 调用 + 能力检测提示 |
| `README.md`、`docs/README.md` | 兼容基线与文档引用同步 |

### 明确不动

- `scripts/build-*.ts`（一次性迁移脚本，重跑会用 `.cache/originals` 覆盖修复结果）→ **不再执行**，并在 README 标注
- `src/` 下任何组件的写法
- 课件正文文案、章节结构、DOM 结构
- 现有代码注释里出现的"Chrome 80"字样（避免几百行无意义 diff；只在**新增/修改处**写 Chrome 60）

---

## 5. 分步执行方案

### 第 1 步 · 建立扫描基线（新建 `scripts/check-chrome60.mjs`）

**为什么先做**：现有扫描器认不出 `?.`/`??`，会导致"假绿"。没有可信的扫描器，后面每一步都无法判断做没做完。

检查项（语法级，命中即致命）：

- `?.` / `??` / `||=` / `&&=` / `??=`
- `catch {`（无绑定，66）
- `#private` / `static {}` / class 字段
- `\p{…}` / `\P{…}` 正则 Unicode 属性转义（64）
- BigInt 字面量 `\d+n`（67）
- `async function*` / `for await` / 动态 `import(` / `import.meta`
- `type="module"` 脚本标签

检查项（CSS，命中分级：`有害` / `无害`）：

- `gap:`（区分 flex / grid）、`min()/max()/clamp()`、`margin-inline` 等逻辑属性、`aspect-ratio`、`:is()/:where()`、`:has()`、`inset`、`backdrop-filter`

产出：一张命中表（文件 : 行号 : 特性），跑在 `dist/` 与 `resources/` 上。

### 第 2 步 · 宿主双产物

1. 新建 `scripts/build-chrome60-legacy.mjs`：
   - 读 `dist/index.html`，抓出 `type="module"` 的 `src`
   - `esbuild.build({ entryPoints:[该文件], bundle:true, format:'iife', target:'chrome60', outfile: assets/index-<hash>.legacy.js })`
   - 在 module 标签前注入两行 `nomodule`（polyfill + legacy）
2. `package.json` 的 `build` 追加这一步
3. 验证方式：`npm run build` 后检查 `dist/index.html` 的两个 script 标签都存在

**不改 `vite.config.ts` 的 target**：现代产物继续按 chrome80 出。

### 第 3 步 · 统一 polyfill 垫片

新建 `resources/_shared/polyfill-chrome60.js`，全部写成 `if (!…) { 定义 }`：

`Promise.prototype.finally` / `Array.prototype.flat(flatMap)` / `Object.fromEntries` / `Object.hasOwn` / `Array.prototype.at` / `String.prototype.replaceAll` / `String.prototype.trimStart(trimEnd)` / `String.prototype.matchAll` / `globalThis` / `queueMicrotask` / `AbortController` + `signal` / `structuredClone` / `Element.prototype.replaceChildren` / `Element.prototype.toggleAttribute` / `ResizeObserver`（最小实现，仅回调尺寸变化）

边界：`Symbol.asyncIterator` 不需要——esbuild 降级后的 async generator 用 `Symbol.for()` 兜底，已实测。

### 第 4 步 · 课件 HTML 挂垫片

60 个 `index.html` 在 `<head>` 里 `theme-boot.js` 之后插入：

```html
<script nomodule src="../../_shared/polyfill-chrome60.js"></script>
```

`hardware/index.html` 的路径层级相同（`../../_shared/`）。

### 第 5 步 · 课件 CSS 渐进增强

新建 `scripts/fix-css-chrome60.mjs`，按「老写法在前、新写法在后」机械插入，**不删除任何现有声明**：

```css
/* grid gap */
grid-gap: 12px;      /* 追加 */
gap: 12px;           /* 原有，保留 */

/* clamp */
width: 320px;                       /* 追加：clamp 中间值的定值 */
width: clamp(240px, 40vw, 420px);   /* 原有，保留 */

/* 逻辑属性 */
margin-left: auto;      /* 追加 */
margin-right: auto;     /* 追加 */
margin-inline: auto;    /* 原有，保留 */
```

覆盖范围：36 个 CSS 的 `gap`、6 个文件的 `clamp/min/max`（17 处，静态值取中间值或按 `min` 兜底防溢出）、2 个文件的逻辑属性（10 处）、`appearance`/`mask-image` 前缀补齐、`overflow-wrap:anywhere` 补 `word-break`、CyberChef `backdrop-filter` 补实色。

### 第 6 步 · 课件 JS 语法降级

新建 `scripts/downgrade-chrome60.mjs`，参考现有 cyberchef 脚本的结构（MARK 幂等 + 守卫断言），但：

- `target: ['chrome60']`
- 扫描器补上 `?.` / `??` / `\p{…}` / BigInt 字面量
- BigInt 字面量处理：`16n` → `BigInt(16)`（正则 + 边界校验，只改字面量不动字符串/注释）
- **去掉** `Image.js` / `PGP.js` 的豁免
- 保持 IIFE 收口检查与"失败即拒绝写盘"

逐文件处理：`bytecode.js`、`gui.js`、`8086game.js`、`dataanalysis.js`、`marked.min.js`、`courseware-kit.js`、CyberChef 22 个 modules + tesseract + forge。

### 第 7 步 · hardware 的 ESM 打包

1. `three.module.js` 里的 `\p{…}` 改写成显式字符类
2. `esbuild.build({ entryPoints:['assets/hardware.js'], bundle:true, format:'iife', target:'chrome60' })` → `assets/hardware.bundle.js`
3. `index.html` 的 `type="module"` 标签改成普通 `<script src="assets/hardware.bundle.js">`
4. 原 ESM 文件保留（不删，便于回溯），但不再被引用

### 第 8 步 · SM2 课件的降级提示

1. 字面量改 `BigInt()` 调用（解析期就能过）
2. 顶层常量改为惰性初始化（避免 Chrome 60 上 `BigInt(0)` 立即 TypeError）
3. 入口处 `if (typeof BigInt !== 'function') { 在密钥生成区域显示「此实验需 Chrome 67+」; return; }`
4. 其余步骤（讲解、演示）不受影响

### 第 9 步 · 文档与约定同步

- `docs/05-chrome60.md` → `docs/05-chrome60.md`，内容升级：基线改 60，新增「CSS 渐进增强写法」小节（老写法在前、新写法在后），补 BigInt / `\p{…}` / `nomodule` 分流三条
- `docs/README.md` 的文档地图与"三条不可协商的约束"同步
- `README.md` 的技术栈与兼容约定段落重写
- 在 `README.md` 标注 `scripts/build-*.ts` 为历史脚本、不再重跑

---

## 6. 验收方式

按用户要求，只做**一次**静态把关 + 一次目视，不写额外自检沙箱、不做重复回归：

1. `npm run build` 通过（含 `tsc --noEmit`、`check-boot-tokens`）
2. `node scripts/check-chrome60.mjs` 输出：语法级命中 **0**；CSS「有害」级命中 **0**
3. 构建产物人工确认一次：
   - `dist/index.html` 同时含 `type="module"` 与 `nomodule` 两个标签
   - `dist/assets/` 下有 `.legacy.js`
   - `dist/resources/_shared/polyfill-chrome60.js` 存在
4. 现代浏览器（本机 Chrome）目视抽样：
   - 宿主：首屏 boot 页正常淡出、侧栏折叠、标签栏、昼夜圆形切换各一次
   - 课件抽 4 页：`ascii`（CSS 重灾）、`hardware`（ESM 打包）、`CyberChef`（降级重灾）、`dataanalysis`（17 处 `?.`）
   - 确认以上页面外观与改造前一致（重点看 grid 间距、居中、字号是否变化）

**不做**：Puppeteer 拉旧版 Chromium、vm 沙箱逐文件执行、逐页截图存档、反复跑同一测试。

---

## 7. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 宿主自研 IIFE，不引入 `@vitejs/plugin-legacy` | 用户选择 A。现有产物是单 chunk 无动态 import，esbuild 重打包一次即可，不加 3 个依赖、不引入 SystemJS 运行时 |
| 2 | **改为双产物分流**（而非只出一份降级版） | 用户补充"现代浏览器应该正常用，Chrome60+ 才降级"。单份降级版会让现代浏览器也跑 ES5 级代码，违反该约束 |
| 3 | `vite.config.ts` 的 target 保持 `chrome80` | 现代产物就该按 chrome80 出；降级只在 `.legacy.js` 上做 |
| 4 | CSS 一律渐进增强，不替换声明 | 替换会让现代浏览器也失去自适应（"布局不要乱"的反面）；老写法在前、新写法在后，两端各取所需 |
| 5 | 语法降级不做双份 | 一个 JS 文件只有一份，但语法降级语义等价，现代浏览器无感；只有 CSS 才需要双声明 |
| 6 | BigInt 字面量统一改 `BigInt()` 调用 | 解析期能过 Chrome 60，现代浏览器语义完全等价；再叠加能力检测分流功能 |
| 7 | `globalThis` / `scrollIntoView(options)` / flex `gap:0` 不处理 | 有守卫、退化为无害行为、"有守卫且无害"三种情况 |
| 8 | 不改现有注释里的"Chrome 80"字样 | 避免几百行无意义 diff；新增/修改处按 Chrome 60 写 |
| 9 | `scripts/build-*.ts` 不再重跑 | 它们从 `.cache/originals` 覆盖生成 `resources/`，重跑会抹掉本轮修复 |
| 10 | CyberChef 全量重降级（用户选 A） | 22 个 modules 全过 chrome60；BigInt 组改写为 Number（48 位时间戳安全，int64 序列化接受精度损失） |
| 11 | marked 就地降级而非换 v4（用户选 A） | 渲染行为零变化，风险控制在转译而非跨版本行为差异 |

---

## 8. 风险点与注意事项

| 风险 | 说明 | 对策 |
|---|---|---|
| **无法真机验证** | 本机没有 Chrome 60，Win7 也不在本机 | 靠扫描器 + 逐条遵守禁用清单；文档写明"样式错乱先确认浏览器版本" |
| **CyberChef 13.8 MB 主包** | 全量重降级耗时长、内存占用高 | 分文件处理、单文件失败即中止不写盘；已有 MARK 幂等机制可断点续跑 |
| **`Serialise.js` int64 精度** | 改 Number 后超过 2^53 的整数会丢精度 | 已在决策中确认接受；该组操作用于 CBOR/BSON 序列化，教学场景极少超范围 |
| **three.js `\p{…}` 改写** | 属手工改正则，改错会影响匹配行为 | 只改 Unicode 属性转义这一处，改完对 `hardware` 页不报错即可 |
| **`nomodule` 分流的加载顺序** | `nomodule` 脚本会阻塞解析；polyfill 必须先于 legacy 执行 | 在 `dist/index.html` 里按 polyfill → legacy 顺序输出 |
| **课件 CSS 批处理误伤** | `gap` 在 flex 与 grid 里语义不同，机械追加 `grid-gap` 在 flex 容器里是无效声明（无害） | 只追加、不删除；追加的声明在不支持的场景下被浏览器忽略 |
| **`.cache/originals` 重跑覆盖** | 后人若重跑 `build-*.ts` 会抹掉修复 | README 与 docs 明确标注该风险 |
| **体积增加** | 宿主多一份 legacy（约 230 KB）+ polyfill（约 8 KB） | 每个浏览器只下载一份，不重复加载；符合既有"资源只加载一次"约束 |
| **Chrome 60 上 3D 性能** | Win7 无 GPU 加速时 WebGL 会极慢甚至拿不到上下文 | 属硬件边界，不在本轮范围；计划中记录，不额外做降级 |

---

## 9. 参考资料

- `docs/05-chrome60.md` — 现有 chrome80 禁用清单（本轮升级为 `05-chrome60.md`）
- `docs/plan-cyberchef-chrome80-fix.md` — CyberChef 降级流水线的历史决策与事故复盘
- `docs/06-migration.md` §8 — 第三方 ESM 落地（3D 实验室）的完整案例
- `scripts/downgrade-cyberchef-chrome80.mjs` — 现有降级器（MARK 幂等 + 守卫断言 + vm 自检）
- `build/resources-plugin.ts:337` — `fs.cpSync`，resources 零转译的事实来源
- esbuild 0.21.5 实测能力（本轮已验证）：能降 `?.`/`??`/逻辑赋值/class 字段/optional catch/async generator/`for await`/`import.meta`；**不能**降 flex gap、`clamp()`、`aspect-ratio`、`:is()`；遇 BigInt 字面量**直接报错拒绝转译**
