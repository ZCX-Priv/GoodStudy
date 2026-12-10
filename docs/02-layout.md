# 02 · 布局与页面骨架

> 宿主壳层（侧栏 + 标签栏 + iframe 舞台）已经实现，本轮不动结构，只补树节点样式。
> 本文重点定义**课件页**（38 个 HTML）的骨架，让每一页都长得像同一本书的不同页。

## 1. 两层布局，不要混用

| 层 | 职责 | 实现 |
|---|---|---|
| 宿主壳 | 选课件、开标签、切主题、搜索 | `src/components/*` + `src/styles/app.css` |
| 课件页 | 讲一个知识点 | `resources/_shared/courseware-kit.css` 的 `.cw-*` 类 |

课件页被包在宿主 iframe 里，**没有自己的侧栏导航**。

### 1.1 两种课件页壳

| 形态 | 用法 | body | 容器 | 例子 |
|---|---|---|---|---|
| 教学页 | 长页阅读 | `class="cw"` | `.cw-page`（1080px 居中） | 发展史、组成部件、ASCII、文件系统、数制、窗口、网络安全概述、主机渗透原理 |
| 仿真页 | 单屏交互仿真 | `class="cw cw-app"` | `.cw-app__bar` + `.cw-app__body`（全屏 grid） | 网络安全 13 页（SQL 注入、攻防演练、工控模拟 …） |
| 应用型 | 工具与游戏 | `class="cw cw-app"` | 自建全屏容器，**不套 `.cw-page`** | 命令行模拟、打字小达人、HexView、Markdown 编辑器 |

仿真页与应用型共享 `body.cw cw-app` 的全屏壳，区别是仿真页用 kit 里现成的 `.cw-app__bar` / `.cw-app__body[data-cols]` / `.cw-app__col`，应用型自己画容器。

`cw-app` 的壳规则已在 `courseware-kit.css` §30 实现（不占 1080px、纵向 flex、内边距 `--sp-4`），课件只需用类名，不要重复定义 `height`/`overflow`。仿真页的内部组件（终端、指标卡、进度条、拓扑、拟真输入）见 `03-components.md` §21–§26。

> 为什么删掉课件页里的 sticky 侧栏：宿主左侧已经是一棵树，课件页再挂一条竖导航会形成"双重导航"，在 1366×768 的教室投影上直接吃掉 1/4 宽度。原 history 的 270px 侧栏、components 的 drawer 抽屉，本轮都改为页眉章节指示 + 页脚翻页。

### 1.2 宿主壳层的品牌图标与侧栏展开

**图标只有一份，尺寸只有两处。**

| 项 | 约定 |
|---|---|
| 唯一文件 | `public/icons/brand.svg`（换图标 = 覆盖这一个文件，无其他副本） |
| 唯一取值出口 | `src/lib/brandIcon.ts` 的 `BRAND_ICON = '/icons/brand.svg'`。组件里不写 `/icons/brand.svg` 字面量，也不用 emoji / 内联 `<svg>` |
| favicon / preload / 首屏图标 | `index.html` 里三处都写占位符 `%BRAND_ICON%`，构建期由 `build/brand-icon-plugin.ts` 替换成同一个值（dev 与 build 同一条路径） |
| PWA 图标 | 由同一份 svg 光栅化后放在 `public/icons/`（192 / 512 / 512-maskable / apple-touch-icon） |

> 2026-12 变更：图标从项目根 `icon.svg`（会被 Vite 输出成 `/assets/icon-<hash>.svg`）移到 `public/icons/brand.svg`，
> 换成**稳定 URL**。理由：PWA manifest 没法写 hash 名，且缓存头已整体移除（`public/_headers` 删除），
> 稳定名 + 无缓存 = 覆盖即生效。副作用：源码里只剩 `brandIcon.ts` 一个定义点，`index.html` 不再有字面量。

尺寸与缩放**只允许**由下面两个类定义，且都必须同时挂 `.brand-icon`：

```css
/* base：只负责等比缩放，不含具体宽高 */
.brand-icon { display: block; flex-shrink: 0; object-fit: contain; object-position: center; max-width: 100%; }

.brand-icon.sidebar__brand-icon { width: 44px; height: 44px; }      /* 侧栏标题左侧：与两行文字块等高 */
.brand-icon.welcome__logo        { width: 96px; height: 96px; }      /* 首页标题上方，max-height: 620px 时降为 72px */
```

- 固定方形占位 + `object-fit: contain`：换成任何比例/格式（SVG/PNG/WebP，有无 `viewBox` 都行）的图片都等比缩放、居中等比留白，不会拉伸、不会撑破布局。
- **禁止**给品牌 `<img>` 写内联宽高、`width: 100%` 或依赖图片自带的 `width/height`：`icon.svg` 只有 `viewBox`，没有内在尺寸。
- **禁止** `aspect-ratio`（Chrome 88 起）：方形由 `width` + `height` 等值给足。
- 侧栏图标的 44px 不是随手取的：`.sidebar__title` 行高 24px + `.sidebar__subtitle` 的 `margin-top: 2px` + 行高 18px = 44px。**改字号必须同时改这三个数**，否则图标不再与文字块等高。
- **图标必须是少形状的几何 SVG**：不要直接塞描摹/矢量化（trace）产物——这类文件常带几十条 `non-scaling-stroke` 细描边，缩到 16–44px 会糊成一团，删掉描边又会满身毛刺。若必须沿用描摹图，先删掉描边层、加 `shape-rendering="geometricPrecision"` 再入库（`icon.svg` 即按此处理，原件备份在 `.cache/icon-original.svg`）。

**侧栏展开是手风琴**（`src/hooks/useExpandedNodes.ts`），语义固定为：

| 操作 | 行为 |
|---|---|
| 点开一个合集（卡片主体） | 展开它并收起其他分支；同时打开**第一项**（该课件停过的章节优先，否则第一个可打开节点） |
| 点合集左侧箭头 | 只展开 / 收起，不打开任何页面 |
| 再点当前已展开的合集 | 收起它（祖先保持展开） |
| 点非合集条目（章节 / 无章节课件） | 收起其他分支，保留它的父级链，被点条目仍在原位可见 |
| 搜索 | 临时展开全部命中（不写 `localStorage`）；清空搜索后回到单一展开链 |

落盘键 `localStorage['goodstudy-expanded']`，值为 `id → true`；id 用 `/` 分段的祖先链即「手风琴展开的那一条链」。

**条目点击不留焦点框**：`.card__main` / `.card__arrow` / `.tool-btn` / `.expand-btn` / `.tab__close` 的 `:focus` 一律 `outline: none`。Chrome 80 没有 `:focus-visible`，做不到“只给键盘画焦点环”，所以键盘用户也没有可见焦点——这是刻意取舍，不是漏写。「当前章节」的 `.card--current` 高亮（浅底 + 蓝边 + 左侧粗条）保留：它表示阅读位置，不是点击焦点；搜索框的 `:focus` 边框提示也保留。

### 1.3 两个加载页：首屏 boot 与课件遮罩

它们是**两件不同的东西**，不要混：

| | 首屏加载页（boot） | 课件遮罩（veil） |
|---|---|---|
| 管什么 | 整个 Web 应用启动：下载 JS 包 → React 挂载 → 首帧 | 单个课件 iframe 在标签里加载 |
| 在哪 | `index.html` 内联 HTML/CSS/ES5 脚本（+ `src/main.tsx` 上报里程碑） | `src/components/LoadingVeil.tsx` + `app.css` 的 `.veil*` |
| 进度 | 真实里程碑 + 受约束缓动，字幕「加载中 · N%」 | 微软式**不确定态**左右摆动，三词滚动字幕（等待响应中 / 加载资源中 / 页面渲染中） |
| 类名 | `.boot*` | `.veil*` |

两者都是**宿主壳层组件**，类名不带 `cw-` 前缀；尺寸比例一致（88px 图标 / 280×4 条 / 13px 字幕），间距一律用子项 `margin`（Chrome 80 没有 flex `gap`）。

#### 1.3.1 首屏加载页（boot）

为什么必须内联：JS 包未到时任何 React 组件都来不及显示，而外部 CSS 是 render-blocking —— 等它到达就不是“首帧”了。

| 层 | 类名 | 尺寸 | 动效 |
|---|---|---|---|
| 图标 | `.boot__mark` / `.boot__logo` | 88×88，`margin-bottom: 24px` | 呼吸 `scale(1 → 1.045)`，2.4s alternate |
| 标题 | `.boot__label` | 16px / 600 / `--boot-text`，`margin-bottom: 18px` | 无 |
| 进度条 | `.boot__track` / `.boot__fill` | 280×4，填充 `--boot-accent`，轨道 `--boot-track` | `scaleX`（无过渡）+ 已完成段内高光 `boot-sheen` |
| 字幕 | `.boot__words` / `.boot__pct` | 13px `--boot-dim`，`margin-top: 16px` | 无 |

文案固定：标题「交互式课件」，字幕「加载中 · N%」。底色用 `--bg-main` 的镜像（不是 `--bg-cat`）：首屏没有“页面底色”要区分，同色底让 200ms 淡出零接缝。

**里程碑（只有真实事件能抬高 `target`）**

| 事件 | 来源 | 值 |
|---|---|---|
| boot 已显示 | 内联脚本执行 | 8 |
| 样式就绪 | 能读到 `--bg-cat`（说明 `tokens.css` 已生效） | 22 |
| 主模块执行 | `src/main.tsx` 顶部上报 | 58 |
| React 已提交 | `FirstPaintMarker` 的 `useEffect` | 82 |
| 首帧已绘制 | 双 `rAF`（+ `setTimeout` 兜底） | 96 |
| 淡出开始 | 同一回调 | 100 |

**三条硬规则（专治「冲上某个大数字再卡住」）**

1. **没有“分母为 0 就顶格”**：里程碑只由事件抬高；没有可测对象时一律算“未达成”，绝不推算大数字。
2. **缓动封顶在下一个未达成里程碑 − 1**：屏幕上任何时刻的数字都小于下一个真实里程碑，结构上不可能虚报。
3. **永不静止**：每 160ms `cur += max(剩余 × 0.08, 0.25)` —— `0.08` 负责“先快后慢”，`0.25` 的下限（约 1.5%/s）保证慢网时数字一直在动；真实里程碑到达时用 `max(剩余 × 0.18, 1.2)` 追赶，避免台阶跳变。

**交接时间轴**：模块执行 `58` → React 提交 `82` → 双帧后 `96` → 立刻 `100` 并补足最短可见 260ms → 200ms 淡出 → 从 DOM 移除。`100%` 只出现在**首帧真的绘制之后**，既不会提前也到得了。

**失败态（两档，都是真说清楚，不做永远转的假动画）**

- **脚本解析 / 加载失败**（`SyntaxError`，或 `<script>` 资源错误，且主模块还没上报过）→ 立刻停表，字幕换成「当前浏览器版本过低，主程序无法运行」或「主程序加载失败」。必须用 `capture` 阶段监听 `error` 才能收到资源错误；只在 `target < 58`（主模块未执行）时判失败，App 跑起来之后的零散报错不会把遮罩再拉出来。
- **超时**：18s 未到首帧 →「加载超时」。

两档共用 `#boot-retry` 那一行，只换 `#boot-retry-text` 的文案，**不新增任何色值**。

**令牌镜像**：内联样式不能引用尚未下载的 `tokens.css`，所以镜像 6 个（`--boot-bg/text/dim/track/accent/on-accent` ↔ `--bg-main/text/text-dim/hover/accent/accent-fg`），由 `scripts/check-boot-tokens.mjs` 在 `npm run build` 里逐项强校验；不一致直接构建失败。**禁止**用 `var(--x, 字面量)` 兜底 —— 回退值会让首帧落到浅色，那正是“先白后黑”。

**禁止**：用 rAF 推进可见性（后台标签会冻结）、用 `width` 表达进度、给数字写 `setInterval` 自增、写死任何非镜像色值。

#### 1.3.2 课件遮罩（veil）

`src/components/LoadingVeil.tsx` + `ContentStage.tsx`，样式在 `app.css` 的 `.veil*`。三层：`.veil__mark`（88px 呼吸）→ `.veil__track` / `.veil__runner`（280×4，左右摆动的不确定态，永远不到 100%）→ `.veil__words-inner`（三词垂直滚动，2.4s 一轮）。

撤除条件是 `loaded && ready`（文档到位 + 课件 `goodstudy-ready`）；三条收尾路：课件自报、`onLoad` 后 1.2s 兜底、**挂载起 15s 总兜底**。总兜底必须在挂载时启动：写在 `onLoad` 里的话，`load` 永不触发时遮罩会永久停留。

`.veil` 带 `background-color` 过渡，切主题不硬跳色（揭示期被 `html.is-theme-snap` 掐掉属期望行为）。

#### 1.3.3 资源只加载一次（缓存分层与图标来源）

**图标只有一份，且只传输一次。** `icon.svg` 在产物里只有一个带 hash 的文件（`/assets/icon-<hash>.svg`），favicon、首屏 boot 的 `<img>`、侧栏/首页的品牌图标全部指向同一 URL；`index.html` 的 `<head>` 最前面用 `<link rel="preload" as="image" href="./icon.svg">` 发起请求，后两者命中这同一次传输。

**favicon 的请求无法消除**：删掉 `<link rel="icon">` 后浏览器会转去请求 `/favicon.ico`（多一个 404，更差）。所以“只加载一次”的含义是：**首访一次真实传输，之后靠缓存零请求**，而不是“Network 面板只有一条记录”。

缓存策略写在 `public/_headers`（Vite 复制到 `dist/_headers`，Netlify 从发布根读取）：

| 路径 | Cache-Control | 理由 |
|---|---|---|
| `/assets/*` | `public, max-age=31536000, immutable` | 文件名带内容 hash，改了就是新 URL |
| `/`、`/index.html` | `no-cache` | 否则发布会看不到新版 |
| `/resources/_shared/*` | `public, max-age=3600, must-revalidate` | 60 个课件共用同一份 kit，上课期间不该反复验证 |
| `/resources/*/assets/*` | `public, max-age=604800, must-revalidate` | 图片/字体/3D 模型；文件名无 hash，不设永久缓存 |
| `/resources/*` | `public, max-age=0, must-revalidate` | 课件正文会修订，必须立刻生效 |

**规则顺序**按“具体在前、兜底在后”排，且兜底是最保守的 `must-revalidate`：Netlify 对命中顺序的文档不够明确，而两种解释下最坏只损失性能（退化成逐次验证），不会出现“课件 HTML 被缓存 7 天、改了学生看不到”。

**构建口径**：默认 `npm run build` **不生成** `.gz/.br`（那是 nginx `gzip_static` 的东西，Netlify 自带 Brotli，白占 17.6 MB 产物与约 45 秒构建）；nginx 部署用 `npm run build:nginx`。CI 里有守卫步骤：产物出现与原始文件同名的 `.gz/.br` 副本直接失败（第三方自带的压缩包如 CyberChef 的 Tesseract 语言包不在此列）。

## 2. 课件页骨架

```html
<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>技术代际：四代演进 · 计算机发展史</title>
  <link rel="stylesheet" href="../../../_shared/courseware-kit.css">
  <link rel="stylesheet" href="../assets/history.css">
  <script src="../../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
  <div class="cw-page">

    <header class="cw-head">
      <ol class="cw-crumbs">
        <li class="cw-crumbs__item">计算机发展史</li>
        <li class="cw-crumbs__item cw-crumbs__item--current">第 2 章</li>
      </ol>
      <h1 class="cw-title">技术代际：四代演进</h1>
      <p class="cw-lead">电子管、晶体管、集成电路描述的是技术代际，不是机器规模。</p>
    </header>

    <main class="cw-body">
      <!-- 内容块，全部使用 docs/03-components.md 里的组件 -->
    </main>

    <footer class="cw-foot">
      <a class="cw-pager cw-pager--prev" href="01-overview.html">
        <span class="cw-pager__dir">上一章</span>
        <span class="cw-pager__name">先分清“第几代”</span>
      </a>
      <span class="cw-pager__index">02 / 10</span>
      <a class="cw-pager cw-pager--next" href="03-fifth-generation.html">
        <span class="cw-pager__dir">下一章</span>
        <span class="cw-pager__name">第五代以后</span>
      </a>
    </footer>

  </div>
  <script src="../../../_shared/courseware-kit.js"></script>
  <script src="../assets/history.js"></script>
</body>
</html>
```

### 相对路径（最容易踩）

| 页面位置 | 引用共享资产 | 引用本课件资产 |
|---|---|---|
| `pages/xxx.html` | `../../../_shared/…` | `../assets/…` |
| `index.html`（课件根） | `../../_shared/…` | `assets/…` |

dev 下路径写错**不会报 404**（vite 会 fallback 到 index.html），表现为整页样式丢失，很难第一眼看出。

### 结构约定

| 类 | 说明 |
|---|---|
| `body.cw` | 课件页标记。提供底色、字体、滚动行为 |
| `.cw-page` | 唯一的外层容器，`max-width: 1080px` 居中，左右 `--sp-6` 内边距 |
| `.cw-head` | 页眉：面包屑 → 主标题 → 导语。**每页只有一个 `<h1>`** |
| `.cw-crumbs` | 章节归属。"课件名 / 第 N 章" 两段，当前段加 `--current` |
| `.cw-title` | 主标题，`--fs-2xl`，`--lh-tight`。标题里**不写英文对仗句**，见 `07-content-style.md` |
| `.cw-lead` | 导语，`--fs-md`，`--text-dim`，`max-width: --measure`。一到两句 |
| `.cw-body` | 内容区，章节序号、正文、图表、练习都放这里 |
| `.cw-foot` | 页脚翻页。首章没有 `--prev`，末章没有 `--next` |
| `.cw-pager__index` | "02 / 10" 形式的章节位置。**不做百分比进度条**（拆页后整页高度已无意义） |

## 3. 内容区垂直节奏

```
.cw-body > * + *        { margin-top: var(--sp-5); }   /* 区块之间 24px */
.cw-body h2             { margin-top: var(--sp-7); }   /* 小节之间 48px */
.cw-body p + p          { margin-top: var(--sp-3); }   /* 段落之间 12px */
```

用 `* + *` 相邻选择器统一节奏，页面里不手写 `margin`。Chrome 80 完全支持。

## 4. 栅格

```html
<div class="cw-grid cw-grid--2">…</div>
<div class="cw-grid cw-grid--3">…</div>
```

```css
.cw-grid { display: grid; gap: var(--sp-4); }
.cw-grid--2 { grid-template-columns: 1fr 1fr; }
.cw-grid--3 { grid-template-columns: repeat(3, 1fr); }
@media (max-width: 820px) {
  .cw-grid--2, .cw-grid--3 { grid-template-columns: 1fr; }
}
```

用 **CSS Grid 而不是 flex**：Chrome 80 的 flex `gap` 不支持（84 才加），grid 的 `gap` 从 66 就有。这是本项目所有多列布局的统一做法。

## 5. 正文栏宽

```css
.cw-prose { max-width: var(--measure); }   /* 68ch */
```

长段落必须包在 `.cw-prose` 里。整页宽的文字在 1920 投影上会拉成一整行，读起来丢行。

## 6. 图片与图表

```html
<figure class="cw-figure">
  <img class="cw-figure__img" src="../assets/img/era-1.webp" alt="第一代电子管计算机 ENIAC">
  <figcaption class="cw-figure__cap">图 2-1　ENIAC（1946）使用约 18000 只电子管</figcaption>
</figure>
```

- 有说明的图一律用 `<figure>` + `<figcaption>`，不写裸 `<img>` 加 `<p>`。
- 高度必须显式给出（`height` 或容器 `padding-top`）：**不能用 `aspect-ratio`**（Chrome 88 才有）。
- 点击放大的图加 `data-kit-lightbox`，由 `courseware-kit.js` 接管。

## 7. 断点

只有两个断点，够用：

| 断点 | 行为 |
|---|---|
| `max-width: 1100px` | `.cw-page` 左右内边距从 `--sp-6` 降到 `--sp-4` |
| `max-width: 820px` | 所有多列栅格变单列；页脚翻页改成上下堆叠 |

教室投影一般是 1366×768 或 1920×1080，820 以下主要照顾窗口分屏。

## 8. 滚动与溢出

```css
body.cw { overflow-x: hidden; }        /* 禁止横向滚动条 */
```

宽表格（4 列以上）必须包一层 `.cw-table-wrap`（`display: block; overflow-x: auto`），不许把整页撑出横向滚动条。`.cw-table` 自身没有 `display: block`，直接写裸宽表会溢出。

## 9. 打印

老师会打印讲义。`@media print` 里：隐藏 `.cw-foot`、去掉底色、表格加边框、`page-break-inside: avoid` 保住卡片完整。

## 10. 自检清单（每页交付前过一遍）

- [ ] 只有一个 `<h1>`，标题不含英文对仗句
- [ ] 所有色值/字号/间距来自令牌，无写死值
- [ ] 长段落包了 `.cw-prose`
- [ ] 多列布局用 `.cw-grid`，没有给 flex 容器加 `gap`
- [ ] 图片有 `alt` 与显式高度，无 `aspect-ratio`
- [ ] 页脚翻页首末章各少一个方向
- [ ] 白昼、夜间各看一眼，文字都读得清

## 11. 标签栏跟随（2026-12 补）

横向标签栏的激活项必须永远完整可见，规则跟浏览器标签条一致：**最小露边**。

| 项 | 约定 |
|---|---|
| 位置算法 | 矩形差 + `scrollLeft` 反推内容坐标（**不用 `offsetLeft`**：`.tabbar` 没有 `position`，`offsetParent` 会一路找到 `body`，把侧栏宽度算进去） |
| 视图边界 | 取「已承诺目标」`pendingLeft`，**不是** `scrollLeft`（后者在动画途中只是中间值，会算出「已经露出」而放弃滚动） |
| 边距 | 12px（`SCROLL_PAD`） |
| 动画 | 自绘 rAF 缓动 160ms（ease-out 三次方）+ 240ms 落地兜底。**不用 `scrollTo({behavior:'smooth'})`**：实测在关动画的浏览器/自动化环境里它是空操作，`scrollLeft` 一点不动 —— 那就是用户说的「标签傻站着」 |
| 触发源 | `activeId`/标签数变化（一帧后量）+ `ResizeObserver`（侧栏折叠、窗口缩放、横竖屏、滚动条出现）+ `visibilitychange`（后台不触发 RO，回前台补量） |
| 交互 | 滚轮（纵向 deltaY 转横向）、按住拖动（Pointer Events，4px 阈值，拖完 120ms 窗口内吞一次 click） |

无障碍：`prefers-reduced-motion: reduce` 时直接定位，不做动画。

## 12. 移动端与窄屏（2026-12 补）

断点只有两个，写在 `src/styles/app.css` 末尾：

| 断点 | 行为 |
|---|---|
| `max-width: 900px` | 侧栏改**抽屉**（`position: fixed` + `translateX(-100%)`，`.sidebar--open` 滑入，`.sidebar--scrim` 遮罩）；标签栏左侧按钮换成菜单图标；点条目/遮罩/Esc 关闭 |
| `max-width: 600px` | 标签收窄（`max-width:150px`）、标签栏内边距 6px、首页字号降一档 |
| `max-width: 720px`（`courseware-kit.css`） | 课件正文兜底：`.cw-grid--2/--3`、`.cw-compare` 单列；`.cw-tabs__bar` / `.cw-table-wrap` / `.cw-pre` 横向滚动；`.cw-field-row` 上下堆叠；`.cw-btn` 36px 高 |

必须知道的三个点：

1. **`collapsed` 在窄屏等于「抽屉关着」**，但`.sidebar--collapsed` 不能归零宽度（宽度 0 的盒子滑进来仍然没东西），所以窄屏重建了宽度。
2. **高度用 `--app-h`**（由 `src/main.tsx` 写 `innerHeight`），不用 `100%` 也不等 `dvh`：Chrome 80 没有 `dvh`（见 `05-chrome60.md` §1）。
3. **安全区**：`viewport-fit=cover` + `#root` 的 `env(safe-area-inset-*)` 内边距，刘海屏/手势条不吃内容。

## 13. PWA（只可安装，无 Service Worker）

| 件 | 位置 |
|---|---|
| 清单 | `public/manifest.webmanifest`（`display: standalone`，192/512/512-maskable 三个图标） |
| 图标 | `public/icons/` 四张（含 `apple-touch-icon.png`），均由 `brand.svg` 光栅化而来 |
| 主题色 | `<meta name="theme-color">`，`index.html` 内联脚本与 `useTheme` 同步改它（白昼 `#ffffff` / 夜间 `#181a1e`，与 `--bg-main` 同值） |

**故意不写 Service Worker**：后台缓存是「改了内容学生还在看旧版」的根因，与「删掉 Netlify 缓存头」是同一个立场。
代价：断网时是浏览器默认错误页。要改这个取舍，先重新讨论缓存策略。
