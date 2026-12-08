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
| 唯一来源 | 项目根 `icon.svg`（换图标 = 覆盖这个文件，无其他副本） |
| 唯一取图出口 | `src/lib/brandIcon.ts` 的 `BRAND_ICON`。组件里不写 `/icon.svg` 字面量，也不用 emoji / 内联 `<svg>` |
| favicon | `index.html` 的 `<link rel="icon" type="image/svg+xml" href="./icon.svg">`，与上面同源（Chrome 80 起支持 SVG favicon） |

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

### 1.3 宿主加载页（课件加载中）

`src/components/LoadingVeil.tsx` + `src/components/ContentStage.tsx` + `src/lib/loadProgress.ts`，样式在 `app.css` 的 `.veil*`。它是**宿主壳层组件，不是课件页组件**，所以类名不带 `cw-` 前缀。

四层，纵向居中，间距一律用子项 `margin`（Chrome 80 没有 flex `gap`）：

| 层 | 类名 | 尺寸 | 动效 |
|---|---|---|---|
| 图标 | `.veil__mark` / `.veil__logo` | 88×88，`margin-bottom: 14px` | 呼吸 `scale(1 → 1.045)`，2.4s alternate |
| 标题 | `.veil__label` | `--fs-lg` 16px / 600 / `--text`，`margin-bottom: 18px` | 无 |
| 进度条 | `.veil__track` / `.veil__fill` | 280×4，填充 `--accent`，轨道 `--hover` | `scaleX`（**无过渡**，条与数字永远同步）+ 已完成段内的高光 `veil-sheen` |
| 字幕 | `.veil__words` / `.veil__pct` | 13px `--text-dim`，`margin-top: 16px` | 无 |

文案固定：标题「交互式课件」，字幕「加载中 · N%」（N 为 0–100 的真实整数，`.veil__pct` 用 `--font-mono` + 定宽 44px，9%→10%→100% 时整行宽度不变）。

**百分比口径（不许改成定时器动画）**：浏览器没有任何 API 能给出“整页还要下载多少字节”，用 `fetch` 预取会与 iframe 争抢同一份资源并把加载串行化。所以进度 = **真实里程碑 + 真实子资源完成比** 加权，每个数字都可查证：

| 信号 | 来源 | 值 |
|---|---|---|
| requested | iframe 已挂载 | 6 |
| committed | `contentDocument.URL` 不再是 `about:blank` | 14 |
| interactive | `contentDocument.readyState === 'interactive'` | 30 |
| resRatio | `img` / `link[rel~=stylesheet]` / `video,audio` 的完成比（**分母在 interactive 后采集**，DOM 已稳定，比例不会因分母增长而回退） | 30 → 80 |
| loaded | iframe `onLoad` | 86 |
| ready | 课件 `goodstudy-ready` 消息 | 100 |

约束：

- **单调不减**：`LoadTracker` 内部 `shown = max(shown, 计算值)`，且只在整数变化时回调 React（最多 10 次/秒）。
- **ready 之前永不到 100%**：100 只有三条路能写——课件自报 ready、`onLoad` 后 1.2s 兜底、**挂载起 15s 总兜底**。总兜底必须在挂载时启动：上一版写在 `onLoad` 里，`load` 永不触发时遮罩会永久停留（真实卡死）。
- **不阻塞**：采样是旁路观察（活动标签 120ms / 后台 300ms），挂载前不做任何预取；读不到 `contentDocument`（跨域）时自动退化为纯里程碑进度，不报错。
- **数字不编造**：进度久不动时不蠕动数字，只让已完成段内的高光流动（`veil-sheen`）表达“还活着”。
- **进度只能用 `transform: scaleX()` 表达，不用 `width`**：width 过渡靠主线程 tick 推进，而加载最吃力的那几百毫秒里主线程正被 iframe 解析占满 —— 实测条会停在 0 宽而数字已是 100%，这就是“进度卡死”的观感来源。`scaleX` 走合成层，不依赖主线程、不触发重排。
- **主题三防**：① `.veil` / `.veil__track` / `.veil__words` 都有颜色过渡（揭示期被 `html.is-theme-snap` 掐掉属期望行为）；② 只用令牌，禁止任何内联固定色；③ `ready` 后淡出前同源读一次课件真实底色，把遮罩底色缓变过去再淡出，消除“白底遮罩 → 深色内容”的硬边。
- **禁止**：给百分比写 `setInterval` 递增、给遮罩写死色值、用 `width` 表达进度、给进度条加 `gap` / `aspect-ratio`、用 `rAF` 推进可见性（后台标签会冻结）。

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
