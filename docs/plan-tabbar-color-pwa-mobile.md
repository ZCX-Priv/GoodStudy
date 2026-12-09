# 计划 · 标签栏跟随 / 填色前景令牌 / 去 Netlify 缓存 + 单源图标 / PWA 与移动端

> 状态：**待确认**（规划模式产出，除本文件外未改动任何文件）
> 日期：2026-12-09
> 本次勘察方式：只读（读文件 + 静态扫描 CSS，未启动 dev server、未写任何缓存）
> 关联：[`plan-netlify-cache-and-single-load.md`](plan-netlify-cache-and-single-load.md)（本次第 3 项推翻其中「分层缓存」部分）、[`plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)、[`01-tokens.md`](01-tokens.md)、[`02-layout.md`](02-layout.md)、[`05-chrome80.md`](05-chrome80.md)

---

## 1. 任务摘要

| 编号 | 任务 | 目标（一句话） |
|---|---|---|
| **A** | 标签栏精准跟随 | 标签超出宽度后，激活项永远自动滚进可视区；像浏览器一样支持滚轮/拖拽横向翻页 |
| **B** | 填色前景令牌彻查 | 任何「实色底」上的文字都显式声明前景令牌，白昼模式下不再出现黑字压蓝底 |
| **C** | 去 Netlify 缓存 + 图标单源 | 删掉 `public/_headers`（含 CI 校验），缓存交回平台默认；`icon.svg` 收成唯一来源，所有引用点由构建期占位符注入 |
| **D** | PWA 可安装 + 移动端适配 | manifest + 图标 + 独立窗口打开（**不写 Service Worker**）；宿主壳层窄屏重排 + 共享 kit 窄屏兜底 |

六处方案分叉已由用户拍板（见 §6），本计划按此收敛，不再发散备选方案。

---

## 2. 现状分析（全部为本次实测）

### 2.1 标签栏：跟随代码存在，但机制不完整

`src/components/TabBar.tsx` 已有一版跟随（`followActive`，第 33–51 行）：用矩形差 + `scrollLeft` 算出标签在滚动内容里的左右边界，超出就 `scrollTo({behavior:'smooth'})`，留 12px 呼吸位。

已识别的具体缺口：

| # | 缺口 | 证据 | 后果 |
|---|---|---|---|
| 1 | **只监听两个事件**：`props.activeId` / `tabs.length` | `TabBar.tsx:54-59` | 窗口 resize、横竖屏切换、字体加载完成后不回补，激活项可能露半个 |
| 2 | **侧栏折叠靠魔法定时器**：固定等 280ms | `TabBar.tsx:7-8,62-67` | 折叠动画时长一改（或低端机跑不完），量到的是过渡中间值 → 滚到错误位置 |
| 3 | **不认「在飞的滚动」** | `followActive` 用 `bar.scrollLeft` 当当前位置 | 连续两次激活（快速点侧栏）时第二次读到动画中间值，可能算出「已露出」而**完全不滚**，就是用户说的「傻乎乎停着」 |
| 4 | **没有滚轮 / 拖拽** | 全文件无 `onWheel` / pointer 处理 | 只能拖 6px 高的滚动条（`app.css:342-344`），桌面端几乎不可用 |
| 5 | 无 `min-width: 0` 兜底 | `app.css:331-340` | 在部分 flex 组合下滚动容器会被内容撑开而不是滚动 |

### 2.2 填色前景：11 条铁定 bug + 约 40 条待判定

扫描口径：`background(-color)` 引用了实色令牌（`--accent-fill` / `--tab-active` / `--ink-panel` / `--ok` / `--danger` / `--warn` / `--info` / `--accent`），但同一规则块里 `color` 缺失或仍是正文令牌。
范围：`src/styles/*.css` + `resources/**/*.css` 共 **66 个 CSS 文件**，命中 **114 条**，落在 **21 个文件**。

**铁定 bug（实色底 + `color: var(--text)`，白昼必是黑字压蓝底）11 条：**

| 文件 | 选择器 | 说明 |
|---|---|---|
| `resources/01-computer-basics/cmdweb/assets/style.css` | `.mode-btn.active` | **用户点名的「模式切换」**（关卡模式/自由练习） |
| 同上 | `#btnStartLevel` | **用户点名的「开始练习」**（实际文案「开始第 1 关」） |
| 同上 | `#studentIdOk` / `#treeGuideOk` / `#quizGuideOk` / `#dirQuizOk` / `#btnRestart` | 同批浮层主按钮 |
| `resources/01-computer-basics/ascii/assets/ascii.css` | `::selection`、`.keyboard-lab::after` | 选中文字与角标 |
| `resources/01-computer-basics/numberbase/assets/numberbase.css` | `.preset-group button:hover, .preset-group button.active` | 预设按钮激活态 |
| `resources/01-computer-basics/keyboard/assets/keyboard.css` | `.balloon .finger-tag` | 指法气泡标签 |

**待判定（约 40 条「实色底但没写 color」）**：绝大多数是**无文字装饰**（进度条 `.cw-meter__bar`、圆点 `.dot`、`::before` 项目符号、滑块 thumb），不需要前景；少数是**带文字的**（如 `crypto.css` 的 `.tile.exe .th`、`dll-explained.css` 的 `.dl-region__tag`、`ascii.css` 的 `.big-glyph`、`numberbase.css` 的 `.base-card::after`），继承正文色后同样会翻车。逐条判定后只改真有文字的。

> 说明：`.cw-btn--primary` 本身是**正确**的（`courseware-kit.css:413-417`：`color: --accent-fg` + `background: --accent-fill`），`:hover` 只换底色、前景从自身继承。所以 kit 是正面样板，坏的是各页自造的按钮。

### 2.3 Netlify 缓存与图标

- `public/_headers`（44 行）全是 `Cache-Control`：`/assets/*` 一年 immutable、`/resources/*/assets/*` 7 天、`/_shared/*` 1 小时、HTML `no-cache`。**用户现在要求整段删掉**。
- `.github/workflows/build.yml:55-61` 有一道「`dist/_headers` 必须存在」的校验，删文件后**必须同步删掉这步**，否则 CI 直接红。
- 图标现状：`dist/assets/` 只有一份 `icon-yoaSaY_C.svg`；引用点 4 处 —— `index.html:10`（preload）、`:12`（favicon）、`:227`（boot `<img src="./icon.svg">`）是**三处字面量**，`src/lib/brandIcon.ts:1` 是 `import icon.svg`。改图标必须同时动两处（HTML 字面量 + import），且 HTML 里三份字面量各写一遍。
- 无 `manifest.webmanifest`、无 `apple-touch-icon`、无任何 PWA 声明。`public/` 目录目前只有 `_headers` 一个文件。

### 2.4 移动端

- `index.html:5` viewport 是 `width=device-width, initial-scale=1.0`，无 `viewport-fit=cover`（刘海屏会留白边），无 `theme-color`。
- `app.css` 只有 2 个媒体查询：`max-height: 620px`（缩首页 logo）和 `prefers-reduced-motion`。**没有任何宽度断点**。
- 壳层硬尺寸：`.sidebar{width:320px;flex-shrink:0}`（`app.css:8-16`）、`.tab{padding:6px 9px}`、`.tool-btn{28×28}` —— 在 375px 宽的手机上一屏只剩 55px 给舞台，且所有点击目标远小于 44px。
- 课件侧：63 个 CSS 里 47 个已有 `max-width` 断点（如 `ascii.css` 一直做到 480px），但深度不一；**本次按 ④B 只补共享层**，不改各页自己的 CSS。
- 共享 kit 里与窄屏直接相关的多列容器：`.cw-grid` / `--2` / `--3`（`display:grid` + `grid-template-columns`）、`.cw-compare`、`.cw-tabs__bar`、`.cw-topo`、`.cw-steps`、`.cw-kpi`、`.cw-table` + `.cw-table-wrap`、`.cw-field-row`、`.cw-term`（终端块）。共 179 个 `cw-*` 类名，窄屏只需覆盖这十来个容器。

---

## 3. 涉及文件 / 模块

| 路径 | 动作 |
|---|---|
| `src/components/TabBar.tsx` | **重写跟随逻辑**：ResizeObserver + 在飞目标 + 滚轮 + 拖拽 |
| `src/styles/app.css` | `.tabbar` 补 `min-width:0` / 触控滚动 / 拖拽光标；**新增移动端断点段**；`.layout` 高度改用 `--app-h` |
| `src/styles/base.css` | 触控优化（`touch-action: manipulation`、`-webkit-text-size-adjust`） |
| `src/App.tsx` | 窄屏首帧默认收起侧栏（`matchMedia`）、抽屉开关状态、抽屉遮罩层 |
| `src/components/Sidebar.tsx` | 窄屏抽屉容器（`sidebar--drawer` 类）、关闭按钮 |
| `src/hooks/useCollapse.ts` | 增加「窄屏视图」语义（折叠 = 抽屉关闭），保持 localStorage 行为兼容 |
| `src/hooks/useTheme.ts` | 切主题时同步 `<meta name="theme-color">` |
| `src/main.tsx` | 挂 `--app-h` 视口高度监听（`innerHeight` / `visualViewport` + resize/orientationchange） |
| `index.html` | viewport 加 `viewport-fit=cover`；`%BRAND_ICON%` 占位符替换三处字面量；`theme-color` / `apple-*` meta；manifest link |
| `build/brand-icon-plugin.ts` | **新增**：Vite 插件，把 `%BRAND_ICON%` 注入 `index.html`（dev 与 build 同一值） |
| `vite.config.ts` | 注册上面的插件 |
| `src/lib/brandIcon.ts` | 改为从单一常量导出（与插件同源） |
| `icon.svg` → `public/icons/brand.svg` | **移动**（`git mv`），换取稳定 URL，PWA 图标也由它派生 |
| `public/icons/*.png` | **新增**：192 / 512 / 512-maskable / 180(apple) 四张，由 `icon.svg` 光栅化后提交 |
| `public/manifest.webmanifest` | **新增** |
| `public/_headers` | **删除** |
| `.github/workflows/build.yml` | **删除**「Verify Netlify headers shipped」步骤（第 55–61 行） |
| `resources/_shared/courseware-kit.css` | **新增**窄屏兜底段（`.cw-grid*` / `.cw-compare` / `.cw-tabs` / `.cw-table` / `.cw-topo` / `.cw-steps` / `.cw-kpi` / `.cw-field-row` / `.cw-term` + 触控尺寸） |
| 11 条铁定 bug 所在 4 个 CSS | 补 `color: var(--accent-fg)`（或 `--ink-fg`，按底色选） |
| 约 40 条待判定规则所在 21 个 CSS | 逐条判定后，只给**有文字**的补前景令牌 |
| `docs/01-tokens.md` | 新增硬规则：「实色底必须显式声明前景令牌，禁止用 `--text` 压 `--accent-fill`/`--ink-panel`/语义实色」 |
| `docs/02-layout.md` | 补「标签栏跟随」「移动端断点与抽屉」「图标唯一来源」三节 |
| `docs/05-chrome80.md` | 补移动端相关的 Chrome 80 禁用项（`dvh`/`svh` 不可用，用 `--app-h`；`overscroll-behavior` 可用） |
| `docs/plan-netlify-cache-and-single-load.md` | 顶部加「后续变更」注记：缓存头已按要求删除 |

---

## 4. 分步执行方案

### A · 标签栏精准跟随（最小露边 + 滚轮/拖拽）

**A1 目标滚动位置算法（替换 `followActive`）**

```
target = clamp(
  0,
  当 active 左边界 - PAD < 视图左  →  active.left - PAD
  当 active 右边界 + PAD > 视图右  →  active.right + PAD - 容器宽
  否则不变,
  scrollWidth - clientWidth
)
```
关键改动是**「当前位置」取 `pendingLeft`（在飞目标），不是 `scrollLeft`（动画中的值）**：一次新的激活发生在上一段平滑滚动途中时，按已承诺的目标继续算，避免「以为已经露出所以不动」。

**A2 触发源换成「事件 + 观察」，去掉魔法时间**

- `useEffect` 依赖 `activeId` / `tabs.length` → `requestAnimationFrame` 内量一次（等这一帧的布局）。
- 新增 `ResizeObserver` 观察 `.tabbar` 本身：侧栏折叠、窗口 resize、横竖屏、滚动条出现都能覆盖，**删除 280ms 定时器**（Chrome 64+ 支持 ResizeObserver，符合 Chrome 80 约束）。
- 保留 12px 呼吸位常量。

**A3 滚轮横向翻页**

- `addEventListener('wheel', …, {passive:false})`：当 `scrollWidth > clientWidth` 时，把纵向 `deltaY` 折算成 `scrollLeft`（`deltaX` 优先），并 `preventDefault()`，让「滚轮在标签条上 = 翻标签」。
- 忽略 `ctrlKey`（保留浏览器缩放）与 `shiftKey`（浏览器自身已横向）。

**A4 按住拖拽**

- `pointerdown`（只在非关闭按钮、非展开按钮上）→ 记录起点与 `scrollLeft`，加 `tabbar--dragging`；`pointermove` 期间 `scrollLeft = start - dx`；`pointerup/pointercancel/lostpointercapture` 收尾。
- 拖拽超过 4px 后设「抑制点击」标志，避免拖完误切标签。
- 用 Pointer Events（Chrome 80 支持），配 `touch-action: pan-y` 保证手机上纵向手势仍可滚页面、横向交给标签条。

### B · 填色前景令牌

**B1 先修 11 条铁定 bug**：底色是 `--accent-fill` / `--accent` 的一律 `color: var(--accent-fg)`；底色是 `--ink-panel` 的用 `--ink-fg`。逐条改，只动 `color` 一行，不重排规则。

**B2 逐条判定约 40 条可疑规则**：判据只有一条 —— **该元素里有没有文字节点**（`::before` 圆点、进度条填充、滑块 thumb、`::selection` 之外的纯色块都不需要前景）。有文字的补前景令牌；纯装饰的明确跳过（在提交信息里列出「判定为装饰，不改」的清单，留痕）。

**B3 运行时对比度扫描（用户选的 C）**

- 用 MOSS 浏览器的 `evaluate` 在**实际渲染**的每个课件页上跑一段对比度走查：
  - 取「直接包含文字的元素」；
  - 背景色 = 向上逐级取第一个非透明 `background-color`（含 `background-image` 的直接标为「无法静态判定」并单独列出）；
  - 对比度按 WCAG：正文 < 4.5:1、大字（≥18.66px 粗体或 ≥24px）< 3:1 即记一条；
  - 跳过 `visibility:hidden`、`opacity:0`、`display:none`、宽高为 0、`.hidden` 子树。
- 只扫**白昼**主题（这是本次问题的发生面），扫描清单 = `resources/*/*/index.html` 全部页面；先把 §2.2 的 21 个候选文件对应的课件排前面，命中率最高。
- 输出一份 JSON 报告（临时文件，不进仓库），B2 里漏判的按报告补齐。
- **不做**：不扫夜间主题（用户没提，且夜间令牌本身就是浅字深底）、不做多分辨率、不做跨浏览器。

### C · 去 Netlify 缓存 + 图标单源

**C1 删缓存**

- 删 `public/_headers`；
- 删 `.github/workflows/build.yml` 的「Verify Netlify headers shipped」步骤；
- 结论：所有资源回到 Netlify 默认（每次验证），**发布即生效，不会滞留旧内容**；
- 同步在 `docs/plan-netlify-cache-and-single-load.md` 顶部加注记（那篇文档的分层缓存已被本次推翻，别让后人照它改回去）。

**C2 图标收成单源（用户选的 A：构建期占位符）**

1. `git mv icon.svg public/icons/brand.svg` —— 换成**稳定 URL** `/icons/brand.svg`（无 hash，与「不留缓存」一致；改名即换图，浏览器不会拿旧 hash 命中）。
2. `src/lib/brandIcon.ts` 变成唯一常量出口：
   ```ts
   export const BRAND_ICON = '/icons/brand.svg';
   ```
   React 侧三处（`Sidebar.tsx:42`、`ContentStage.tsx:210`、`LoadingVeil.tsx:78`）继续用它，**一行不改**。
3. `build/brand-icon-plugin.ts`（新）：`transformIndexHtml` 把 `index.html` 里的 `%BRAND_ICON%` 全部替换为同一个 `BRAND_ICON` 值；dev/build 同值，Vite 不再为它生成 hash 副本。
4. `index.html` 三处字面量 → `%BRAND_ICON%`（preload / favicon / boot `<img>`），并补 `<link rel="manifest">`。
5. 结果：**改图标只动 `public/icons/brand.svg` 一个文件**；页面内所有引用同一个 URL，浏览器只传输一次。

> 口径说明：本次「icon」只指**品牌图标**，不涉及课件侧的 lucide 图标桥（`src/lib/hostIcons.ts` + `_shared/icon-fallback.js`，那是另一套机制，不动）。

### D · PWA 可安装 + 移动端适配

**D1 PWA（不写 Service Worker，用户选的 A）**

- `public/manifest.webmanifest`：
  ```json
  {
    "name": "交互式课件",
    "short_name": "交互式课件",
    "start_url": "./",
    "scope": "./",
    "display": "standalone",
    "background_color": "#ffffff",
    "theme_color": "#ffffff",
    "lang": "zh-CN",
    "icons": [
      { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
      { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
      { "src": "/icons/icon-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
    ]
  }
  ```
- 图标光栅化：`icon.svg` 是 1024 视口的矢量图，本机**没有** cairosvg / ImageMagick / Inkscape（实测），Pillow 也解析不了 SVG。方案：用 MOSS 浏览器把 SVG 画进 canvas → `toDataURL('image/png')` → 落盘四张 PNG（192 / 512 / 512-maskable / 180 apple）。**一次性生成、产物提交**，不引入 `sharp` 之类的依赖。
- `index.html` 补：`viewport-fit=cover`、`<meta name="theme-color">`、`apple-mobile-web-app-capable`、`apple-mobile-web-app-status-bar-style`、`<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">`。
- `useTheme` 切主题时更新 `theme-color`（白昼 `#ffffff` / 夜间 `#181a1e`，值与 `tokens.css` 一致）。
- **明确不做**：不写 SW、不注册、不做离线页 —— 与「不滞留旧内容」保持一致；因此安装后在断网时表现为普通错误页，这是取舍，不是遗漏。

**D2 宿主播层窄屏重排**

断点（写在 `app.css` 末尾单独一段，Chrome 80 语法）：

| 断点 | 行为 |
|---|---|
| `max-width: 900px` | 侧栏改**抽屉**：`.sidebar{position:fixed; left:0; top:0; bottom:0; width:84vw; max-width:320px; transform:translateX(-100%)}`，`.sidebar--open{transform:none}`；新增 `.sidebar-scrim`（`rgba` 走 `--overlay`）；舞台铺满 |
| 同上 | 标签栏左侧出现**汉堡按钮**（复用 `.expand-btn` 形态），点开抽屉；抽屉打开时点遮罩/条目即关 |
| `max-width: 600px` | 标签收窄（`max-width:150px`、字号 12.5px）、`.tabbar` 内边距收到 6px、点按目标提到 40px 高 |
| 触控通用 | `.tool-btn` / `.expand-btn` / `.tab__close` / `.card` 的命中区 ≥ 40px；`body{-webkit-text-size-adjust:100%}`；可滚动区加 `-webkit-overflow-scrolling:touch` |

- **高度补偿**：Chrome 80 没有 `dvh`。`main.tsx` 里监听 `resize` / `orientationchange`，把 `document.documentElement.style.setProperty('--app-h', innerHeight + 'px')`，`.layout{height:var(--app-h,100%)}`。地址栏收起/展开时舞台不会漏底。
- 窄屏首帧默认收起：`useCollapse` 初值在 `matchMedia('(max-width:900px)').matches` 时取收起；宽屏仍读 localStorage，行为不变。
- 安全区：`#root` 左右/底部 padding 走 `env(safe-area-inset-*)`（配 `viewport-fit=cover`）。

**D3 共享 kit 窄屏兜底（影响全部 60 页）**

在 `courseware-kit.css` 末尾加 `@media (max-width: 720px)` 段，**只用 `grid` 的 `gap`（`grid-gap` 在 Chrome 80 可用），不碰 flex `gap`**：

| 容器 | 窄屏处理 |
|---|---|
| `.cw-grid`、`.cw-grid--2`、`.cw-grid--3` | `grid-template-columns: 1fr`（单列） |
| `.cw-compare`、`.cw-compare__col` | 上下堆叠，去掉左右分栏边框 |
| `.cw-tabs__bar` | `overflow-x:auto` + `white-space:nowrap`，标签条横向滚动 |
| `.cw-table` | 保持原表，外层 `.cw-table-wrap` 给 `overflow-x:auto` + 触控滚动 |
| `.cw-topo`、`.cw-steps`、`.cw-kpi` | 单列 / 自动换行 |
| `.cw-field-row` | 上下堆叠，输入框 100% 宽 |
| `.cw-term`、`.cw-pre`、`.cw-code` | `overflow-x:auto`，长行不撑破页面 |
| `.cw-chapter`、`.cw-page` | 左右内边距从 `--sp-6/--sp-7` 降到 `--sp-4` |
| `.cw-btn` | 高度 36px（触控友好），与桌面 32px 分档 |

- 只加「窄屏兜底」，**不改桌面表现**：所有规则都包在 `@media (max-width:720px)` 里。
- 逐页改课件自己的 CSS（④C）**本次不做**，留作后续专项。

---

## 5. 验收方式

| # | 项 | 方法 | 判据 |
|---|---|---|---|
| 1 | 类型与构建 | `npm run typecheck` + `npm run build` | 0 error；`dist` 内不再有 `_headers` |
| 2 | 标签跟随 | `npm run dev`，用 MOSS 浏览器连开 15 个标签（`evaluate` 里批量 `onOpen`） | 每次新开/切换后 `evaluate`：`activeTab.getBoundingClientRect()` 完全落在 `.tabbar` 可视矩形内（左右各 ≥8px 余量）；快速连点 3 个不同标签后仍成立 |
| 3 | 滚轮 / 拖拽 | 同上页面，`browser` 在标签条上发 `wheel` 与 `drag` | `scrollLeft` 发生变化且激活标签仍可见；拖完不误触标签切换 |
| 4 | 容器变化 | 折叠/展开侧栏（`collapse()`），再改窗口宽度 | 激活标签保持完整可见（ResizeObserver 生效，无 280ms 依赖） |
| 5 | 11 条铁定 bug | 打开 cmdweb，读 `.mode-btn.active` / `#btnStartLevel` 的 `getComputedStyle().color` | 等于 `rgb(255,255,255)`（`--accent-fg`），且对比度 ≥4.5:1 |
| 6 | 逐页对比度 | 按 §4 B3 扫白昼主题 | 文字节点对比度 <4.5:1（小字）/ <3:1（大字）的条目 = 0；报告留档；已知的 21 个候选文件对应课件必须全覆盖 |
| 7 | 图标单源 | `grep -rn "icon.svg\\|brand.svg" index.html src/ public/`；构建后看 `dist` | 只有 `public/icons/brand.svg` 一处文件；`index.html` 里三处都是 `/icons/brand.svg`；`dist` 里没有 `assets/icon-*.svg` |
| 8 | PWA 清单 | 读 `dist/manifest.webmanifest` + `dist/icons/*.png` | 字段齐全（name/start_url/display/icons 含 maskable）；4 张 PNG 存在且尺寸正确；HTML 里 manifest/apple/theme-color 都在 |
| 9 | 可安装性 | MOSS 浏览器打开构建产物 → 看 `evaluate` 里 `navigator.serviceWorker.controller === null` 且 manifest 可解析 | 满足「可安装、零 SW」；**安装弹窗本身需人工在真实浏览器点一次确认**（无法脚本化，如实说明） |
| 10 | 窄屏布局 | 用 `window.open(url,'_blank','width=390,height=844')` 打开壳层（MOSS 浏览器接管该弹窗则直接截图；接管不到就改用真实手机看一次） | 侧栏默认收起、汉堡按钮可开抽屉、遮罩可关、标签条横向滚动、舞台无横向溢出 |
| 11 | 课件窄屏兜底 | 同样窄窗口打开 `resources/01-computer-basics/ascii/index.html`（+ 两页有 `.cw-grid--3`、`.cw-table` 的） | 单列堆叠、无横向溢出、按钮高度 36px |
| 12 | 视觉回归（目视） | 白昼/夜间各看一页代表页 + 首页 | 无黑字压深底、无白字压浅底；标签条不抖动 |

> 验证预算：每条判据只验一次；不做全量课件截图对比、不做多分辨率矩阵、不重复跑同一测试。第 10、11 项若弹窗接管失败，就如实报告「已按 CSS 核对 + 需用户手机确认」，不反复换法子折腾。

---

## 6. 假设与决策（含用户已拍板的六项）

| # | 决策 | 依据 |
|---|---|---|
| 1 | **图标**：构建期占位符单一来源（`%BRAND_ICON%` + `/icons/brand.svg`），不做 data URI | 用户选 A。data URI 会在 HTML 与 JS 各嵌一份 base64（+约 37KB 首屏） |
| 2 | **Netlify 缓存**：`public/_headers` 整个删除 + 删 CI 校验 | 用户选「A 整个删掉」。缓存是「滞留旧内容」的唯一来源，交回平台默认最省心 |
| 3 | **PWA**：只做可安装，零 Service Worker | 用户选「A 只做可安装」。SW 会引入新的缓存失效面，与第 2 项立场矛盾 |
| 4 | **移动端**：壳层重排 + `courseware-kit.css` 窄屏兜底 | 用户选 ④B。共享层一次覆盖 60 页；逐页改（④C）留后续 |
| 5 | **颜色彻查**：11 条铁定 + 约 40 条逐条判定 + 运行时对比度扫描 | 用户选 ⑤C。静态扫描分不清「装饰」与「文字」，只有实渲染能定案 |
| 6 | **标签栏**：最小露边 + 滚轮/拖拽 | 用户选 ⑥A。不做居中（每次切换整条滑动更晃） |
| 7 | 图标换稳定 URL（无 hash） | 既然不留缓存，hash 的唯一价值（配合 immutable）已消失；稳定名让「改图标 = 覆盖一个文件」 |
| 8 | PNG 图标用浏览器 canvas 生成 | 本机无 cairosvg/ImageMagick/Inkscape，Pillow 不解析 SVG；canvas 方案零新依赖 |
| 9 | `--app-h` 变量代替 `dvh` | Chrome 80 是硬约束，`dvh/svh` 不可用；`innerHeight` + resize 监听是等价做法 |
| 10 | `sidebar` 折叠语义在窄屏 = 抽屉关闭 | 复用现成的 `useCollapse`（localStorage 兼容），避免两套状态打架 |
| 11 | 不改 `ContentStage` 的 `MAX_LIVE_FRAMES=6` | 与本次目标无关，属既有的内存权衡 |
| 12 | 不做 SW、不做预压缩、不动 `build:nginx` | 均超出本次四项任务范围 |

---

## 7. 风险点与注意事项

| 风险 | 影响 | 应对 |
|---|---|---|
| 删 `_headers` 忘删 CI 校验 | GitHub Action 直接红，发布中断 | 两步同一个提交改完；本地先跑 `npm run build` 确认 `dist` 无 `_headers` 且 CI 步骤已删 |
| 图标移入 `public/` 后路径写错 | 首屏 boot 图 404（白屏区露空） | 只保留一个常量 `BRAND_ICON`，插件替换后本地 `build` + 打开产物确认 `/icons/brand.svg` 200 |
| 无 hash 的图标 + 浏览器强缓存 | 换图标后个别用户仍看旧图 | 无 `_headers` 后默认每次验证；若仍滞留，改名 `brand-2.svg` 即可（在文档里写明这条逃生口） |
| ResizeObserver 在隐藏 iframe / 后台标签里不触发 | 切回来时位置偏差 | `visibilitychange` 回前台补一次 measure |
| 滚轮 `preventDefault` 抢走页面滚动 | 用户想用滚轮滚侧栏却翻了标签 | 只在 `event.currentTarget === .tabbar` 且标签条真的可滚（`scrollWidth > clientWidth`）时拦截 |
| 拖拽与点击冲突 | 拖完误切标签 | 4px 阈值 + 拖拽期间抑制 `click` |
| 抽屉 + iframe 触摸手势打架 | 手机上划不动/误触 | `touch-action` 分档：`.tabbar{pan-y}`、抽屉内 `auto`、舞台 `auto`（交给 iframe 自己） |
| 对比度扫描被 60 个 iframe 拖慢 | 耗时长 | 分批（每个课件一次 navigate+evaluate），只扫白昼，命中即停手补规则，不追求全量截图 |
| 对比度扫描误报 | 噪音淹没真问题 | 显式排除：背景含 `background-image` / 渐变 / 伪元素装饰 / 透明遮罩层，报告里单列「无法判定」 |
| `apple-touch-icon` 缺 PNG 时 iOS 输出灰块 | 桌面图标难看 | 四张 PNG 与 manifest 同一个提交提交；缺任何一张视为未完成 |
| 窄屏兜底把桌面样式串味 | 桌面回归 | 所有窄屏规则严格包在 `@media (max-width:720px)` / `900px` 内；桌面各看一页确认 |
| Chrome 80 语法越界 | Win7 教室直接白屏 | 新增 CSS 只用 `grid-gap`/`transform`/`transition`/`overflow`；新增 JS 只用到 `ResizeObserver`/PointerEvent（均 Chrome 64+）；提交前过一遍 `docs/05-chrome80.md` 清单 |

---

## 8. 参考资料

- 既有缓存/图标方案（本次推翻其缓存部分）：[`plan-netlify-cache-and-single-load.md`](plan-netlify-cache-and-single-load.md)
- 标签栏与加载层历史：[`plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)
- 令牌权威表（含 `--accent-fill` / `--accent-fg` / `--ink-panel` / `--overlay`）：[`01-tokens.md`](01-tokens.md)
- 布局与图标唯一来源：[`02-layout.md`](02-layout.md) §1.2、§1.3
- Chrome 80 / Win7 禁用清单：[`05-chrome80.md`](05-chrome80.md)
- 关键实现位置：`src/components/TabBar.tsx:33-67`、`src/styles/app.css:331-419`、`resources/_shared/courseware-kit.css:395-434`、`public/_headers`、`.github/workflows/build.yml:54-61`、`index.html:7-12,225-228`、`src/lib/brandIcon.ts`
- 本机工具链实测：`node v24.19.0`、`bun 1.3.14`、`python 3.13.1 + Pillow 13.0.0`（无 cairosvg / ImageMagick / Inkscape / puppeteer / playwright）
