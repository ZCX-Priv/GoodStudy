# 05 · Chrome 80 / Windows 7 兼容约束

> 硬约束，不是加分项。教室里的机器可能是 Win7 + Chrome 80，任何"现代浏览器才有"的写法都等于白屏。
> 构建层面已锁定 `target: chrome80` / `cssTarget: chrome80`，但**语法降级不覆盖 API 与 CSS 特性**，写代码时要自己避开。

## 1. CSS 禁用清单

| 特性 | 最低 Chrome | 替代写法 |
|---|---|---|
| flex 容器的 `gap` | 84 | 子项 `margin-right/margin-bottom`，或改用 `grid`（grid 的 `gap` 从 66 起可用） |
| `inset: 0` | 87 | 写 `top/right/bottom/left` 四条 |
| `:focus-visible` | 86 | 用 `:focus` + `outline` |
| `:is()` / `:where()` | 88 | 写完整选择器列表 |
| `aspect-ratio` | 88 | 定高 + `object-fit`，或容器 `padding-top` 占位 |
| `backdrop-filter` | 76（但 Win7 无 GPU 合成会严重掉帧） | 用实色 `background-color` |
| `color-scheme` | 81 | 不用，主题靠 `data-theme` 手动切 |
| `scrollbar-width` | 121 | 只用 `::-webkit-scrollbar` |
| `text-wrap: balance/pretty` | 114 / 117 | 手动断行或不处理 |
| 逻辑属性 `margin-inline` 等 | 87 | 写物理属性 |
| `::view-transition-*` 伪元素 / `startViewTransition()` | 111 | 见 §1.1：**只能当能力增强分支**，不得当核心机制 |

**可用且放心用**：CSS 变量、`grid` + `gap`、`clamp()/min()/max()`、`position: sticky`、`@media (prefers-color-scheme)`、`transform`、`transition`、`object-fit`、`auto-fill/minmax`、`counter`。

### 1.1 昼夜圆形揭示的双分支（2026-12 补）

`src/lib/themeSweep.ts` 有两套实现，运行时按能力选，**不是 polyfill**：

| 分支 | 判定 | 实现 | 代价 |
|---|---|---|---|
| VT | `document.startViewTransition` 存在（Chrome 111+） | 浏览器自己给新旧主题各拍一张快照，只对新快照的 `::view-transition-new(root)` 做 `clip-path` 圆形动画 | 合成器层混合，成本与 DOM 规模无关 |
| Legacy | 上面不存在（Chrome 80 / Win7） | 克隆旧画面 → 锁旧令牌色 → 舞台位旧底色块 → 对 `.layout` 做 `clip-path` 圆形揭示 | `clip-path` 走**重绘**不走合成层（`circle()` 插值 Chrome 55+），Win7 无 GPU 加速时是主要开销来源 |

约束三条：

1. Legacy 分支是**唯一必须在 Chrome 80 上跑得动**的路径，任何新增效果先写进它；VT 分支只是锦上添花。
2. `::view-transition-*` 系列规则写在 `app.css` 里对 Chrome 80 无害（未知伪元素整条被丢弃），但**不得**把切换逻辑建立在这些伪元素上。
3. 两条分支共用同一对令牌（`--dur-4` + `--ease-reveal`）与同一个入口函数；时长/缓动只准在一处改。

## 2. JS / TS 禁用清单

| 特性 | 最低 Chrome | 替代 |
|---|---|---|
| 逻辑赋值 `||=` `&&=` `??=` | 85 | 写完整 `if` |
| `Array.prototype.at()` | 92 | `arr[arr.length - 1]` |
| `Object.hasOwn()` | 93 | `Object.prototype.hasOwnProperty.call()` |
| `String.prototype.replaceAll()` | 85 | `split(x).join(y)` 或全局正则 |
| `structuredClone()` | 98 | `JSON.parse(JSON.stringify())` 或手写 |
| `Promise.any()` | 85 | `Promise.allSettled()` |

**可用**：可选链 `?.` 与空值合并 `??`（Chrome 80 正好支持）、`Promise.allSettled`、`import()`、`class` 字段（转译后可用）。

### 2.1 第三方 bundle 必须过降级流水线

`vite.config.ts` 里的 `target: chrome80` **只管 `src/` 里自己写的代码**。`resources/` 下的课件与第三方产物是原样静态拷进 `dist/` 的，一个字节都不会被转译。

最隐蔽的是**字符串里的代码**：CyberChef 把 5 个 Worker 的源码以字符串内联在 `assets/main.js` 里，运行时用 `new Blob([源码])` 造 worker —— 构建工具不会进字符串里降级，于是主线程能跑、Worker 一解析就报 `Unexpected token '='`（2026-12 的实际故障）。

引入或升级第三方 bundle 时固定四步：

1. 跑 `node scripts/downgrade-cyberchef-chrome80.mjs`（幂等，带 MARK 标记会跳过）；
2. 跑 `--audit`，语法命中必须 0；
3. **看脚本自带的运行时自检是否全绿** —— 它会把每个产物丢进 `vm` 沙箱真的执行一遍。语法 0 命中 ≠ 能跑：2026-12-08 的事故里，`static#t` 被改写成 `static__gs_t`（完全合法的 JS），语法扫描和 `new Function()` 都放行，产物却在模块顶层抛 `TypeError`，而错误以 `Uncaught (in promise)` 出现，界面没有任何提示；
4. 至少冒烟一次**真实操作**（不要只看首屏 —— 按需加载的 modules 只有用到时才会炸）。

详见 `10-cryptography.md` §1.1。

## 3. 构建配置（已生效，不要改）

```ts
build: {
  target: ['chrome80'],
  cssTarget: 'chrome80',
},
optimizeDeps: { esbuildOptions: { target: 'chrome80' } },
```

不引入 `@vitejs/plugin-legacy`：它面向 IE11，对 Chrome 80 只是徒增体积。

## 4. 字体

Win7 没有 PingFang / Hiragino / system-ui，字体栈必须让**微软雅黑排第一**：

```css
--font: "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", "Heiti SC", sans-serif;
```

微软雅黑在小字号下字重偏粗，正文最小 14px（`--fs-md`），12px 只用于注释。

## 5. 迁移时实际清理过的问题

原官网三套课件都是"现代浏览器"写法，本轮重构时逐项修掉：

| 位置 | 原写法 | 处理 |
|---|---|---|
| `computer_components` 侧栏 / 顶栏 / 灯箱遮罩 | `backdrop-filter: blur(16px)` | 全部删除，改实色 |
| `computer_components` 灯箱 | `inset: 0` | 改 `top/right/bottom/left` |
| `computer_components` 9 处 | flex `gap` | 改 `margin` 或 `grid` |
| `computer_history` 背景 | `radial-gradient` 光斑 + 24px 大圆角 | 整页重做，改令牌配色 |
| 三套课件 | 130+ 处硬编码深色值 | 重写为令牌驱动 |

## 6. 检查方法

```bash
# 构建（含类型检查）
npm run build

# 禁用语法扫描：产物里不该出现这些
rg -n "\|\|=|&&=|\?\?=|\.at\(|replaceAll\(|Object\.hasOwn" dist/ resources/ --glob "*.js"

# CSS 禁用特性扫描
rg -n "inset:|:is\(|:where\(|:focus-visible|aspect-ratio|backdrop-filter" resources/_shared resources/*/*/assets --glob "*.css"
```

flex `gap` 无法用正则可靠判断（要判断父元素是否 flex），改用人工检查：搜 `display: flex` 所在的规则块里有没有 `gap:`。

## 6.1 两个“不是语法、胜似语法”的坑（2026-12 补）

扫描禁用清单扫不出来，但一样会让 Chrome 80 直接白屏：

| 坑 | 为什么扫不到 | 替代写法 |
|---|---|---|
| `Array.prototype.at()` | 是**运行期** API，源码里只是一次方法调用；三方库（three r170 有 7 处、marked v15）里到处都是 | 用 `resources/_shared/polyfill-at.js` 垫片，在依赖脚本**之前**引入；已存在则不覆盖 |
| import map（`<script type="importmap">` + 裸模块名 `from 'three'`） | import map 本身是 Chrome 89+，而裸模块名看起来像普通字符串 | 把裸模块名改成**相对路径** `from './vendor/three.module.js'`（静态相对 ESM 导入 Chrome 61+ 就有）；vendor 文件内部的 `from 'three'` 也要一并改 |
| 顶层 await（模块顶直接 `await`） | 是一个关键字，不在禁用表里 | 收进 `async function`，再 `.catch(错误兜底)` |

第三方 ESM 落地的完整案例见 `06-migration.md` §8（3D 实验室）。

### 6.2 移动端相关的三个 Chrome 80 边界（2026-12 补）

| 想用 | Chrome 80 结果 | 替代 |
|---|---|---|
| `100dvh` / `100svh` / `100lvh` | 未知单位，整条声明被丢弃 → 手机地址栏收放时舞台漏底或被顶出屏外 | `--app-h`：`src/main.tsx` 用 `innerHeight` 写到 `<html>`，`.layout { height: var(--app-h, 100%) }` |
| `env(safe-area-inset-*)` | ✅ 可用（Chrome 69+），但必须配合 `<meta name="viewport" content="…, viewport-fit=cover">` 才有非 0 值 | 已在 `index.html` 与 `base.css` 落地 |
| `overscroll-behavior` | ✅ Chrome 63+ 可用 | 可放心用于抽屉/滚动容器 |

**可用的现代 API（已核实，不必绕）**：`ResizeObserver`（Chrome 64+）、Pointer Events（Chrome 55+）、`Element.scrollTo`（61+，但 `behavior:'smooth'` 可能被环境忽略，见 `02-layout.md` §11）、`MediaQueryList.addListener`（所有版本可用；`addEventListener` 要到 84 才稳，代码里两个分支都写了）。

## 7. 老实说清楚

本机没有真实的 Chrome 80 环境。当前保证来自三件事：
构建 target 降级、逐条遵守禁用清单、扫描脚本把关。
**若教室机器上出现样式错乱，第一件事是确认浏览器版本**，再用"禁用清单"逐条比对，而不是盲改。
