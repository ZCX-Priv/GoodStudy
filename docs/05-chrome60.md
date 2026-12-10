# 05 · Chrome 60 / Windows 7 兼容约束

> **硬约束，不是加分项**。教室里的机器可能是 Win7 + Chrome 60，任何"现代浏览器才有"的写法都等于白屏。
>
> 基线：**Chrome 60**（2017-07，V8 6.0）。上一个版本本文档的基线是 Chrome 80，2026-12 全线下调。
>
> 一条总纲：**现代浏览器必须继续跑现代代码，降级只在老浏览器生效**。
>
> ⚠️ **“老浏览器”不等于“Chrome 60”**：`nomodule` / `type="module"` 的分界线是 **61**，而本项目真正需要的语法分界线（`?.` / `??`）是 **80**。61–79 落在中间：支持 module，却不支持 `?.`。任何用「支不支持 module」做的分流都会把它们误送进现代包，首屏直接卡死（2026-12 实测 Chrome 61：dev 卡 21%、产物卡 57%）。分流一律用**目标语法能力探测**，见 §4。

---

## 1. 四条总通道

一份代码覆盖 Chrome 60 → 最新版，靠这四条各管一段，不要混用：

| 层 | 机制 | Chrome 60 | 最新 Chrome | 能否 polyfill |
|---|---|---|---|---|
| **运行时 API**<br>`ResizeObserver`、`Object.fromEntries`… | 能力检测垫片，`if (!('x' in window))` 才定义 | 补上缺失的 | **全部守卫跳过**；loader 探测后不下载 | ✅ 能 |
| **语法**<br>`?.` `??` class 字段 `async generator` | 构建期转译到 `chrome60` 语法集 | 能解析执行 | 跑转译版，语义等价 | ❌ 不能：语法错误在**解析期**，代码没机会执行到 polyfill |
| **CSS 特性**<br>grid `gap`、`clamp()`、逻辑属性 | 渐进增强：老声明在前、新声明在后 | 用老声明 | 用新声明（浏览器自动覆盖） | ❌ 不能：CSS 没有运行时补丁 |
| **HTML 加载** | 内联 ES5 探 `?.` → 现代装 `type="module"`，老版装垫片 + legacy | 装垫片 + legacy | 装 `type="module"` | — |

**BigInt 是第五类，只能改写法**：`16n` 字面量在 Chrome 60 是解析期错误、且无法 polyfill。统一改写成 `BigInt(16)` **调用**，语义完全等价、现代浏览器零变化；再叠加 `typeof BigInt === 'function'` 的能力检测，让 Chrome 60 走降级分支（Number 运算或提示）。

---

## 2. CSS

### 2.1 禁用清单

| 特性 | 最低 Chrome | 替代写法 |
|---|---|---|
| **flex 容器的 `gap`** | 84 | 子项 `margin-right/margin-bottom`，或改用 `grid` |
| **grid 容器的 `gap` 简写** | 66 | 前面补一条同值的 `grid-gap`（57 起可用） |
| `min()` / `max()` / `clamp()` | 79 | 前面补一条静态 px 兜底 |
| `inset: 0` | 87 | 写 `top/right/bottom/left` 四条 |
| `:focus-visible` | 86 | 用 `:focus` |
| `:is()` / `:where()` | 88 | 写完整选择器列表 |
| 逻辑属性 `margin-inline` 等 | 87 | 前面补物理属性 `margin-left/right` |
| `aspect-ratio` | 88 | 定高 + `object-fit`，或容器 `padding-top` 占位 |
| `backdrop-filter` | 76（Win7 无 GPU 合成会严重掉帧） | 实色 `background-color` 兜底 |
| `color-scheme` | 81 | 不用，主题靠 `data-theme` 手动切 |
| `scrollbar-width` / `scrollbar-color` | 121 | 只用 `::-webkit-scrollbar` |
| `appearance: none` 无前缀 | 84 | 前面补 `-webkit-appearance` |
| `mask-image` 无前缀 | 120 | 前面补 `-webkit-mask-image` |
| `overflow-wrap: anywhere` | 80 | 前面补 `word-break: break-word` |
| `text-wrap: balance/pretty` | 114 / 117 | 手动断行或不处理 |
| `display: contents` | 65 | 容器透明化，影响 JSON 折叠视图 |
| `env(safe-area-inset-*)` | 69 | 被忽略，padding 退化为 0（无害） |
| `::view-transition-*` / `startViewTransition()` | 111 | 只能当能力增强分支，不得当核心机制，见 §2.3 |

**可用且放心用**：CSS 变量、`grid` 布局本身、`position: sticky`、`transform`、`transition`、`object-fit`、`auto-fill/minmax`、`counter`、`place-items`（59）、`@supports`。

### 2.2 渐进增强写法（本项目唯一允许的 CSS 兼容手段）

**老写法在前、新写法在后**。现代浏览器读到第二条会覆盖第一条；Chrome 60 不认识第二条，整条丢弃、保留第一条。视觉零差异。

```css
/* grid 间距 */
grid-gap: 12px;      /* Chrome 60 用这条 */
gap: 12px;           /* 现代浏览器用这条，与上一条等价 */

/* 自适应宽度 */
width: 320px;                        /* Chrome 60 用固定值，保证不溢出 */
width: clamp(240px, 40vw, 420px);    /* 现代浏览器用响应式 */

/* 居中 */
margin-left: auto;
margin-right: auto;
margin-inline: auto;  /* 现代浏览器用这条 */
```

三条纪律：

1. **只追加，不删除、不改写现有声明**。删掉新声明等于把现代浏览器也降级了。
2. **兜底值必须是"不会溢出"的那一侧**。`clamp()` 拿不准时取较小值。
3. **批处理走脚本**：`node scripts/fix-css-chrome60.mjs`（幂等），不要手工逐条改。

### 2.3 昼夜圆形揭示的双分支

`src/lib/themeSweep.ts` 有两套实现，运行时按能力选，**不是 polyfill**：

| 分支 | 判定 | 实现 | 代价 |
|---|---|---|---|
| VT | `document.startViewTransition` 存在（Chrome 111+） | 浏览器自己拍新旧主题快照，只对新快照做 `clip-path` 圆形动画 | 合成器层混合，成本与 DOM 规模无关 |
| Legacy | 上面不存在（Chrome 60 / Win7） | 克隆旧画面 → 锁旧令牌色 → 舞台位旧底色块 → 对 `.layout` 做 `clip-path` 圆形揭示 | `clip-path` 走**重绘**不走合成层，Win7 无 GPU 加速时是主要开销来源 |

约束三条：

1. Legacy 分支是**唯一必须在 Chrome 60 上跑得动**的路径，任何新增效果先写进它；VT 分支只是锦上添花。
2. `::view-transition-*` 规则写在 `app.css` 里对 Chrome 60 无害（未知伪元素整条被丢弃），但**不得**把切换逻辑建立在这些伪元素上。
3. 两条分支共用同一对令牌（`--dur-4` + `--ease-reveal`）与同一个入口函数；时长/缓动只准在一处改。

---

## 3. JS / TS

### 3.1 禁用清单

| 特性 | 最低 Chrome | 替代 |
|---|---|---|
| 可选链 `?.` | 80 | `a && a.b` 或 `a == null ? void 0 : a.b`（构建期自动降级） |
| 空值合并 `??` | 80 | `a != null ? a : b`（构建期自动降级） |
| 逻辑赋值 `\|=\|` `&&=` `??=` | 85 | 写完整 `if` |
| class 字段 / `#private` / `static {}` | 72 / 74 / 94 | 构建期自动降级 |
| 无绑定 `catch {}` | 66 | `catch (e) {}`（构建期自动降级） |
| `async function*` / `for await` | 63 | 构建期自动降级（体积会变大） |
| 动态 `import()` | 63 | 静态 import 或构建期打包 |
| `import.meta` | 64 | 构建期降级为空对象 |
| 正则 Unicode 属性转义 `\p{…}` | 64 | 写成显式字符类 |
| BigInt 字面量 `16n` | 67 | `BigInt(16)` **调用**（见 §1） |
| `Array.prototype.at()` | 92 | `arr[arr.length - 1]`，或垫片 |
| `Object.hasOwn()` | 93 | `Object.prototype.hasOwnProperty.call()`，或垫片 |
| `String.prototype.replaceAll()` | 85 | `split(x).join(y)`，或垫片 |
| `structuredClone()` | 98 | `JSON.parse(JSON.stringify())`，或垫片 |
| `Promise.any()` | 85 | `Promise.allSettled()` |

**可用（Chrome 60 原生支持，别绕）**：`async/await`（55）、`class`、模板字符串、解构、展开、箭头函数、`Map/Set/WeakMap`、`Proxy`（49）、`Symbol`、`Promise`、`fetch`（42）、`IntersectionObserver`（51）、`Element.closest`（41）、`NodeList.forEach`（51）、`Object.entries/values`（54）、`String.padStart`（57）、`WebAssembly`（57）、`<dialog>`（37）。

### 3.2 构建期自动降级 vs 手工改

- `vite build` 的 `target: chrome80` 只管 **`src/` 里的宿主代码**，且不处理 API（只处理语法）。
- `resources/` 下的课件是 `fs.cpSync` 原样拷进 `dist/` 的，**一个字节都不会被转译**。语法降级必须走 `scripts/downgrade-chrome60.mjs`。
- `esbuild target=chrome60` 能降：`?.` `??` `||=` `&&=` class 字段（含私有）`catch {}` `async function*` `for await` `import.meta`。
- `esbuild` **不能**降：`flex gap`、`clamp()`、`aspect-ratio`、`:is()`、`\p{…}` 正则、**BigInt 字面量（会直接报错拒绝转译）**。

### 3.3 第三方 bundle 必须过降级流水线

最隐蔽的是**字符串里的代码**：CyberChef 把 5 个 Worker 的源码以字符串内联在 `assets/main.js` 里，运行时用 `new Blob([源码])` 造 worker —— 构建工具不会进字符串里降级，于是主线程能跑、Worker 一解析就炸。

引入或升级第三方 bundle 时固定三步：

1. 跑 `node scripts/downgrade-chrome60.mjs`（幂等，带 MARK 标记会跳过）；
2. 跑 `node scripts/check-chrome60.mjs`，语法命中必须 0；
3. 至少冒烟一次**真实操作**（不要只看首屏 —— 按需加载的 modules 只有用到时才会炸）。

---

## 4. 构建：双产物 + 运行时能力探测分流

`dist/index.html` 里不再有静态入口标签，换成一个内联 ES5 引导器（由 `scripts/build-chrome60-legacy.mjs` 在 `vite build` 之后写入）：

```html
<script>
  (function () {
    var legacy = false;
    try { new Function('var o={x:1};return o?.x'); } catch (e) { legacy = true; }
    if (!legacy) { /* 装 type="module" 的现代包，就这一份 */ return; }
    /* 先装垫片，垫片 onload 之后再装 legacy IIFE（chrome60 语法） */
  })();
</script>
```

- 判据是 `?.`（Chrome 80），**不是** `nomodule`（Chrome 61）
- 现代浏览器：只下载 `index-<hash>.js` 一份，零降级
- 60–79：只下载 `polyfill-chrome60.js` + `index-<hash>.legacy.js`，一个字节现代包都不碰

> ⚠️ **不要再退回 `nomodule`**：实测 Chrome 61 上现代包在解析期就死（`SyntaxError: Unexpected token {`），首屏停在 54%、向 57% 封顶，用户看到的就是「卡住了」。构建脚本里带了反向断言：产物一旦出现 `nomodule` 属性或静态 `type="module"` 入口，`npm run build` 直接失败。

脚本做三件事：

1. 用 esbuild 把现代产物重打成 IIFE / `chrome60`，产出 `*.legacy.js`；
2. 用 `check-chrome60.mjs` 的扫描器**断言 legacy 产物语法 0 命中**，不过就拒绝写盘；
3. 把入口标签换成上面的引导器，并断言「无 nomodule 属性、无静态 module 入口」。

`vite.config.ts` 的 `target` 保持 `chrome80` **不要改**——现代产物就该是 chrome80 级别；chrome60–79 版本由上面这个后处理单独生成。

不引入 `@vitejs/plugin-legacy`：它面向 IE11、带 SystemJS 运行时，对老 Chrome 只是徒增体积。

### 4.1 dev 服务器（`npm run dev`，5173）同样能跑老浏览器

`build/legacy-dev-plugin.ts`（`apply: 'serve'`，dev-only）让 5173 直接支持 60/61：

- HTML 里注入同一套 ES5 探测；老浏览器先同步拉垫片，再请求 `/src/main.tsx?legacy=1`；
- 带 `?legacy=1` 的请求由中间件在**响应阶段**改写：`import.meta` 换成变量、`/@vite/client` 与 `/@react-refresh` 换成 stub、子模块地址自传播 `?legacy=1`、最后 esbuild 降到 `chrome60`（顺带修掉源码里的 `catch {}`）；
- 现代浏览器完全不受影响，HMR 一点不少。

代价：**legacy 通道没有 HMR**，改完手动刷新；报错行号指向降级后的代码。

> 为什么不在 `transform` 钩子里做：Vite 的 import-analysis 在用户 post 插件之后跑，会把 import 地址上的查询串**规范化掉**，传播必然断链（实测 `from "/src/App.tsx?legacy=1"` 被重写成 `from "/src/App.tsx"`）。

---

## 5. 运行时垫片

`resources/_shared/polyfill-chrome60.js`，经 `resources/_shared/polyfill-chrome60-loader.js` 引入：

```html
<script src="../../_shared/polyfill-chrome60-loader.js"></script>
```

loader 只在**真缺 API**时才用 `document.write` 同步插入垫片（现代浏览器只花几百字节）。
**不能用 `<script nomodule>`**：61–79 认 `nomodule`，却仍然缺 `Object.fromEntries`(73) / `ResizeObserver`(64)，垫片被跳过 —— 实测 Chrome 61 上这些全是 `undefined`。

三条纪律：

1. **全部能力检测**：`if (typeof X !== 'function')` 才定义，有原生实现绝不覆盖。
2. **ES5 写法**：`var` + `function`，这个文件本身要能被 Chrome 60 解析。
3. **只补 API，不改行为**。

覆盖：`Promise.finally`、`Array.flat/flatMap`、`Array.at`、`Object.fromEntries`、`Object.hasOwn`、`String.at/replaceAll/trimStart/trimEnd/matchAll`、`globalThis`、`queueMicrotask`、`AbortController`、`structuredClone`、`Element.replaceChildren/toggleAttribute`、`ResizeObserver`、`Symbol.asyncIterator`。

新增课件页时记得挂上（`node scripts/inject-polyfill-chrome60.mjs` 幂等补插）。

---

## 6. 字体

Win7 没有 PingFang / Hiragino / system-ui，字体栈必须让**微软雅黑排第一**：

```css
--font: "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", "Heiti SC", sans-serif;
```

微软雅黑在小字号下字重偏粗，正文最小 14px（`--fs-md`），12px 只用于注释。

---

## 7. 检查方法

```bash
# 静态把关（唯一权威判据）：语法级 + CSS 有害项必须 0
node scripts/check-chrome60.mjs
node scripts/check-chrome60.mjs --root=resources --only=css
node scripts/check-chrome60.mjs --verbose          # 列出全部命中

# 完整构建（含双产物生成与语法断言）
npm run build
```

扫描器是**状态机**不是正则：字符串、注释、模板（含 `${}` 插值）、正则字面量里的 `?.` `??` 一律不算命中。命中分三级：

- `fatal`：解析期就死，白屏。**必须 0**。
- `css-harmful`：声明被丢弃致布局异常。**必须 0**（渐进增强后消失）。
- `css-benign`：被忽略但无害（`scroll-behavior`、`scrollbar-width`、`env()`、`aspect-ratio` 等在真实使用中无害的项）。只统计不拦。

---

## 8. 已知边界

| 边界 | 说明 |
|---|---|
| **真机验证范围** | 已用桌面便携版 **Chromium 61.0.3159.0** 经 CDP 实测：dev(5173) 与产物(preview) 均达首屏 100%、控制台零异常、只下载自己那一份；课件页（ascii / hardware）垫片已生效。**Chrome 60 本身没有二进制可跑**，60 侧结论来自「61 同分支」（两者都缺 `?.` 与 `import.meta`）。**教室机器出现样式错乱，第一件事是确认浏览器版本**，再按本文逐条比对。 |
| **SM2 两个课件** | `cryptoprac` / `sm2keygen` 的椭圆曲线运算是纯 BigInt，Chrome 60 无法执行。已降级为「此实验需 Chrome 67+」提示，其余内容正常。 |
| **CyberChef 部分操作** | int64 序列化（CBOR/BSON）与 X.509 时间戳在 Chrome 60 走 Number 分支，超 2^53 的整数会丢精度。 |
| **Win7 无 GPU** | 3D 课件（hardware）在无 GPU 加速的 Win7 上可能拿不到 WebGL 上下文。属硬件边界。 |
| **`scripts/build-*.ts` 已冻结** | 那些是一次性迁移脚本，从 `.cache/originals` 重新生成 `resources/`，**重跑会抹掉本轮的兼容修复**。不要再执行。 |

---

## 9. 迁移时实际清理过的问题（历史记录）

| 位置 | 原写法 | 处理 |
|---|---|---|
| `computer_components` 侧栏 / 顶栏 / 灯箱遮罩 | `backdrop-filter: blur(16px)` | 全部删除，改实色 |
| `computer_components` 灯箱 | `inset: 0` | 改 `top/right/bottom/left` |
| `computer_components` 9 处 | flex `gap` | 改 `margin` 或 `grid` |
| `computer_history` 背景 | `radial-gradient` 光斑 + 24px 大圆角 | 整页重做，改令牌配色 |
| 三套课件 | 130+ 处硬编码深色值 | 重写为令牌驱动 |
| 全站（2026-12 降到 Chrome 60） | grid `gap` 简写 / `clamp()` / 逻辑属性 | 补 `grid-gap` / 静态兜底 / 物理属性（见 §2.2） |
