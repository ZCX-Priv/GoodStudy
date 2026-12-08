# 06 · 迁移对照：旧页 → 新风格

> 这份对照表是"把一套老课件换成新皮"的操作手册。原则：**结构与文案不动，只换皮**。
> 顺序很重要：先换页壳，再换组件，最后收拾零散内联样式。

## 1. 页壳对照

| 旧结构 | 新结构 | 说明 |
|---|---|---|
| 左侧 sticky 导航 `aside.sidebar` + `.nav` | 无 | **仅限教学长页**。应用型课件（自带应用级导航/工具栏，见 `01-tokens.md` §12.2）必须保留侧栏：它是仿真界面的一部分，删掉不仅双重导航不存在，还会连带删掉 JS 依赖的锚点 |
| 顶部 `.topbar` + `.crumb` | `.cw-crumbs` | "课件名 / 第 N 章"，不再显示"主线 03 / 11"这种内部编号话术 |
| 顶部进度条 `.progress-wrap` | `.cw-pager__index` | 拆页后整页高度已无意义，不做百分比 |
| `<h1>` / `<h2>` 正文标题 | `.cw-title`（每页唯一） | |
| `.lead` | `.cw-lead` | |
| `.eyebrow`（英文引导行） | **删除** | `Mainline 01 · Overview` 这类是最明显的模板化痕迹 |
| `.lesson-footer` 上一节/下一节按钮 | `.cw-foot` + `.cw-pager` | 用真链接，不用 JS 切课 |
| `.mobile-toggle` / `.mobile-tools` | 删除 | 宿主负责响应式 |

## 2. 组件对照

| 旧 | 新 | 备注 |
|---|---|---|
| `.card`（h3 + p） | `.cw-card` + `__head/__title/__body` | |
| `.kicker` | `.cw-badge` 或保留短类名（见 04 §4） | |
| `.pill` / `.badge red/green` | `.cw-badge--warn/--ok/--danger` | |
| `.callout` / `.warn` / `.ok` / `.danger` | `.cw-callout--info/--warn/--ok/--danger` | |
| `.compare`（table） | `.cw-table` | |
| `.flip` / `.flip-inner` / `.flip-face` | `.cw-flip[data-kit-flip]` | 高度必须定死 |
| `.quiz`（JS 生成） | `.cw-quiz[data-kit-quiz]`（静态 HTML） | 题干/选项/解析写死在页面里 |
| `.q` / `.opts` / `.opt`（已有静态题） | 保留短类名 + 重写样式 | 见 `components.js` |
| `.drag` / `.drop` / `.bucket` | `.cw-dnd[data-kit-dnd]` 或 `.cw-dnd__zone` | 原生 HTML5 拖拽 |
| `.img-lightbox`（自建灯箱） | `.cw-lightbox` | 图片加 `data-kit-lightbox` 即可 |
| `.drawer` 支线抽屉 | 独立 `branches.html` 页 + 锚点 | 拆页后不需要模态 |
| `.glossary` 术语抽屉 | 独立 `glossary.html` 页 | 保留搜索框 |
| `.terms` / `.term` | 保留短类名 + 重写样式 | |
| `style="color:var(--muted)"` 等内联 | 用 `components.css` 顶部的**别名区**接住 | `--muted → --text-dim` 等 |
| `style="font-size:24px"` | **删除** | 内联字号破坏字号阶梯 |

## 3. 执行顺序

1. **抽图**：`bun scripts/extract-courseware.ts <slug> <目标目录>`，把 base64 图片落地。
2. **写页级 CSS**：`assets/<课件>.css`。第一段放"别名区"（把旧变量名映射到令牌），再按组件重写。
3. **切页**：按原 `section` / `lesson` 边界切，一页一个知识点。用 `scripts/build-*.ts` 做机械部分。
4. **换页壳**：套 `02-layout.md` §2 模板，补 crumbs / title / lead / pager。
5. **收拾交互**：能用 kit 的用 kit（`data-kit-*`），剩下的搬进 `assets/<课件>.js`。
6. **扫残留**：`rg -n "#[0-9a-fA-F]{3,8}|rgba?\(" assets/*.css`，除令牌定义外应为 0。
7. **目视**：白昼 + 夜间各看一页，重点看对比度与溢出。

## 4. 三套课件的实际处理（本次记录）

| 课件 | 原形态 | 处理 |
|---|---|---|
| 计算机发展史 | 4.0 MB 单文件，深色科幻风（radial-gradient、cyan/purple、24px 圆角），10 个 section | 切 10 页；重写 `history.css`（代际面板/三轴/图鉴/对比/服务器动画/分类练习）；16 张 webp 抽出；交互重写为 `history.js` |
| 计算机组成部件 | 640 KB 单文件，浅色卡片风，11 个 lesson + 抽屉支线 + 术语 | 切 13 页（10 主线 + 自测 + 支线 + 术语）；原 CSS 130+ 硬编码色值 → 重写 `components.css` 并保留短类名；12 张 jpg 抽出；自测题改静态 HTML + `components.js` |
| 组成部件重建练习 | 50 KB，几乎无设计，拖拽建树 + SVG 连线 | 只换皮：正文与 37 KB 拖拽脚本原样保留，重写 `sorting.css` |

**遗留取舍**：

- 冯·诺依曼机器图里原来的图形化连线（伪元素画线 + 流动圆点动画）改为文字箭头。原因：原实现依赖精确定位与动画，Chrome 80 下风险高于收益，且课堂上"箭头方向"比"流动光点"更好讲。
- 原移动端折叠菜单删除（宿主负责）。
- 原"打印/导出 PDF"按钮删除：浏览器自带打印，`@media print` 已做适配。

## 4.1 计算机基础剩下 8 个课件（2026-12）

同一分类里剩下的 8 个课件全部本地化，分两类处理：

| 课件 | 原形态 | 章节 | 处理 |
|---|---|---|---|
| 文件系统 | 10 张 slide + 进度条 + prev/next | 10 | 拆章；删 topbar/进度条/navbar；JS 删幻灯片切页与左右键盘，保留资源管理器、相对路径解析、判题 |
| ASCII | 落地页 hero + 4 个 section + 顶栏导航 + 主题开关 + 大字模式 | 5 | hero 单独立章（字符实验台）；删顶栏/导航/主题/大字模式；JS 删主题切换、大字模式、IntersectionObserver 导航高亮；`escapeHtml` 的 `replaceAll` 改全局正则（Chrome 85+） |
| 数制 | hero + 5 个 section + 顶栏导航 + CTA | 6 | 拆章；`--teal/--coral/--gold` 三色系收敛到 accent/语义色；`converter.js` + `app.js` 原样合并，逻辑一行未改 |
| 窗口 GUI | 左侧栏（nav + 学习路径 + 进度卡）+ content（hero/lab/bottom） | — | **应用型**：`body.cw cw-app` 全屏壳，保留 `.layout` 双栏、侧栏与顶栏，只换令牌。2026-12 修正：此前按“教学长页”拆 3 章并删掉侧栏/顶栏，而 `gui.js` 一行未改，第 76 行 `$('#helpButton').onclick` 在 `null` 上抛错，`hydrateIcons()` 之后的初始化（图标、inspector、时钟、视图渲染）全部没跑；教训见 §5 第 8 条 |
| HexView | 全屏工具 | — | 应用型：保留 `div.app` 全屏三段与虚拟滚动 JS，只换令牌 |
| 命令行模拟 | 三栏 + 可拖拽列宽 | — | 应用型：保留 `#mainGrid` 与 5 个 JS 零改动；终端区两主题都用 `--bg-cat` |
| 打字小达人 | 三屏切换 + 72 关 | — | 应用型：保留全部游戏逻辑；8 档气球色按 `01-tokens.md` §12.1 收敛到令牌色源，8 处渐变改纯色 |
| Markdown 编辑器 | toolbar + editor + preview | — | 应用型：代码块由深色块改 `--bg-cat`；补 `Array.prototype.at` 垫片（marked v15 用到，Chrome 92+） |

**迁移状态**：`computer-basics` 12 个课件现已全部本地化，`hardware`（three.js 3D 拆解）2026-12 补齐，细节见 §8。

**可复用的三个脚本**：

| 脚本 | 作用 |
|---|---|
| `scripts/extract-courseware.ts --with-assets` | 存档：单文件课件存 HTML，多文件课件把 css/js 一并落下 |
| `scripts/restyle-css.ts` | 令牌化：色值/字号/间距/圆角换令牌，flex gap 转子项 margin，清 backdrop-filter / inset / 渐变 / 彩色阴影 |
| `scripts/postprocess-css.ts` | 收尾：彩色阴影→`--shadow-1`，残留 `:root` 变量定义清除 |

单课件页面装配：`scripts/build-ascii-page.ts` / `build-filesystem-page.ts` / `build-numberbase-page.ts` / `build-gui-page.ts`（教学页拆章）与 `scripts/build-app-page.ts`（应用型换壳）。

## 5. 容易翻车的地方

1. **路径层级**：`pages/` 下是 `../../../_shared/`，课件根是 `../../_shared/`。写错就是白屏，且 dev 下 vite 会 fallback 到 `index.html` 而不是报 404，很难发现。
2. **`data-kit-*` 拼错**：不会报错，只是不工作。逐个交互点一遍。
3. **翻牌定高**：`.cw-flip` 必须有高度。文字超长会截断，宁可加高也不要溢出。
4. **主题同步**：页面 `<head>` 里忘了 `theme-boot.js`，夜间模式会闪白一下。
5. **内联样式残留**：会让个别元素在夜间模式下发灰或不可读，扫一遍再交付。
6. **JS 里的相对路径**：`assets/<课件>.js` 里的 `var IMG = '../assets/img/'` 之类常量，基准是**页面**不是 js 文件。页面搬家（`pages/` → 课件根）时要一起改，只改 HTML 会漏掉所有动态渲染的图。
7. **200 不代表资源存在**：dev 服务器会把缺失路径 fallback 成 `index.html` 并返回 200。校验资源要看 `content-type`（`node scripts/check-assets.mjs`）。
8. **删 DOM 前先看 JS 有没有引用它**：只要 `assets/*.js` 里出现 `$('#xxx')` / `getElementById('xxx')`，那个 id 就必须留在页面里。少一个 id 的后果不是“样式丢失”，而是在该行**抛 TypeError**，后面的全部初始化（图标水合、视图渲染、时钟、拖拽绑定）一起不执行——页面看起来像“只迁移了一半”，根因却是一行 null 引用。改结构前先 `rg "\\$\\('#" assets/*.js` 对一遍 id。
9. **应用型课件不要套 `cw-page`**：判断依据是“页面自身是否带应用级导航/工具栏”。带（侧栏、菜单栏、工具栏、状态栏）→ `cw-app` 全屏壳，保留原布局；不带（就一个正文长页）→ `cw-page` 拆章。错判会导致“删了必须留的骨架”。

## 6. 仿真型页面（网络安全 16 课件）的对照

这类页面的实体是「一块面板 + 一个状态机」，正文往往只有一两百字，**不能套长文的 `cw-chapter`**（切章会切断状态与几何计算）。它们用 `cw-app` 全屏壳，组件按下表换：

| 旧写法 | 新组件 | 说明 |
|---|---|---|
| `body{display:flex}` + `.container` / `.panel` | `body.cw.cw-app` + `.cw-app__bar` + `.cw-app__body[data-cols]` | 字段布局走 grid，不用 flex gap |
| `.debug-console` / `.server-log` / `.terminal` / `.log-box` / `.hex-display` / `.terminal-log` | `.cw-term` + `.cw-term__bar` + `.cw-term__body` + `.cw-term__line` | 颜色全部取 `--sim-*`（`01-tokens.md` §12.3） |
| 终端行状态（`span style="color:#hex"` / `.warning` / `.log-error`） | `.cw-term__line--ok/--warn/--danger/--dim` | 日志只追加，不整体 `innerHTML =` |
| `.stat-box` / `.stat-value` / `.display-value` | `.cw-kpi`（深底加 `--sim`） | 数值用 `--font-mono` |
| `.progress-bar` / `.progress-fill` | `.cw-meter`（深底加 `--sim`） | 宽度只能走 `--v` 自定义属性 |
| `.network-diagram` / `.network-node` / `.connection-line` | `.cw-topo`（深色画布加 `cw-topo--sim`） | 几何（`--x/--y`、连线宽高与旋转）由课件 JS 写 |
| `.search-box` / `.url-bar` / `.input-group` / `.fake-login` | `.cw-field` / `.cw-field-row` / `.cw-field-row--prefix` | 输入 32px 高，与 `.cw-btn` 对齐 |
| `.badge.status-in` / `.pill.red` | `.cw-badge--ok/--warn/--danger/--neutral` | 按状态语义映射，不按原颜色 |
| `.concept-tooltip` 自建提示框 | 本页 css 的 `.xxx-tooltip` + `.is-open` | kit 不提供 tooltip |
| `style="color:#hex"` | 删掉，改 class + 令牌 | 页面 CSS 里出现 hex 即缺陷 |
| `style="width:68%"` | `style="--v:68%"` + `.cw-meter__bar` | 全篇只此一处允许的内联（另有拓扑坐标） |
| `el.className = '...'` 整体覆写 | `classList.add/remove` | 否则会清掉设计系统附加的类 |
| `el.style.display = 'none'/'block'` | `hidden` 属性或 `.is-hidden` 类 | 避免与 css 的 `display` 撞优先级 |
| 无限循环装饰动画（发光、呼吸、闪烁） | 删掉；状态只用颜色/描边表达 | 熔毁这类真有语义的保留，且由 kit 统一在 `prefers-reduced-motion` 里关 |
| 渐变色卡面 | `.cw-card` + 1px 描边 | 禁渐变、禁彩色阴影 |
| emoji | `<i class="cw-icon" data-lucide="Name">` | 对照 `03-components.md` §20 映射表 |

**三个不许动的**：判定/时序逻辑（正则、`includes`、`setTimeout` 序列、状态机分支）、关键帧名（JS 里内联引用的 `animation` 名）、文案（含数字与错别字）。原有的逻辑缺陷也保持原样（例如“同题改选重复加分”），修它属于内容修订，不是换皮。

**验收**：`bun scripts/check-cybersec.ts` 一次扫完 16 页——结构、章节、色值、Chrome80 禁令、emoji、外链、图标白名单、`item.json` 状态全部逐项列出。

## 7. 恶意代码分析 10 页（2026-12）

这批分成四类，迁移手法各不相同；详细登记见 `10-malware.md`。

| 类型 | 课件 | 处理 |
|---|---|---|
| 全屏工具（单屏交互） | PE 格式、PE 文件查看器、时间戳转换器 | `cw-app` 壳 + 原解析脚本整段外置；原有色块改语义软底，hex 视图走 `--sim-*` |
| 幻灯片（Tailwind 运行时） | CheatEngine 入门 | 整体重写：弃 Tailwind 510 KB 运行时与工具类，7 屏文案与翻页状态机保留 |
| 宽版长页（实验台） | 动态内存分配 | `.cw-page` 放宽到 1180px，2 章；四块面板共享运行时状态，不拆散 |
| 指导书长页（模板同构） | CE 实战、动态基础、动态高级、静态高级 | 写 `scripts/build-guide-pages.ts` 批量生成：从 `<template>` 或 `S[N]` 取正文，逐字搬运，只换结构与类名 |
| 教学长页 | DLL 与 EXE | 6 章沿用原 id；删 Google Fonts 与 `backdrop-filter`；自测章改 `cw-quiz` 静态 HTML |

三个只在这批出现的新问题：

1. **正文不在 HTML 里**：指导书四页的正文分别在 `<template id="step-tmpl-N">`（三页）与 `<script>` 的 `S[N]` 字符串（dynamicbasic）里。直接读页面 DOM 会得到空壳，必须从模板/脚本源码取。
2. **Tailwind 运行时**：`<script src="tailwind.css">` 实际是一个 510 KB 的 JS（content-type 写成 text/css）。这类页面不能用「换令牌」救活（色值全在工具类里），只能重写。
3. **数字实体 emoji**：`&#127919;` `&#10004;` 这类写法绕过了一般的 emoji 正则，必须先解码 `&#NNN;` / `&#xHH;` 再做图标映射，否则会在正文里留下字面实体。

验收用 `bun scripts/check-malware.ts`（比 `check-cybersec.ts` 多两项：本地图片存在性、`item.json` 去 `url`）。

> 图片懒加载会产生假 404：`loading="lazy"` 的图在视口外时 `naturalWidth === 0`，看起来像全挂了。核对资源要么 `fetch` 看 `content-type`，要么把 `loading` 改 `eager` 后再看 `complete`。

## 8. 计算机硬件 3D 实验室（2026-12）

源站 `cmd.goodstudy.fun/hardware/` 是 three.js 三维拆解工具。当年留在远程的两个理由（7.8 MB 资源、import map 要 Chrome 89+）现在都不成立，处理办法如下。

| 环节 | 做法 |
|---|---|
| 资源 | 7.79 MB 全量落地：`computer.glb` 6.3 MB + `vendor/three.module.js`（r170）1.3 MB + `GLTFLoader` / `OrbitControls` / `RoomEnvironment` / `utils/BufferGeometryUtils` |
| import map | 删掉。`app.js` 与 4 个 vendor 文件的裸模块名 `'three'` 全部改成相对路径（静态相对 ESM 导入 Chrome 61+ 就能跑） |
| 顶层 await | 源站 `app.js` 在模块顶写 `await new GLTFLoader()…`（Chrome 89+），改成 `loadModel()` 异步函数 + `.catch(showStartupError)` |
| `.at()` | three r170 里有 7 处，靠 `resources/_shared/polyfill-at.js` 兜（与 mdeditor 共用同一个垫片） |
| 页壳 | `body.cw.cw-app`（kit 已定义 flex 列 + 100vh + 窄屏放开滚动）。**保留自定义 `.topbar` / `.workbench` / `.parts-panel` / `.viewer-panel` / `.detail-panel` 与全部 id**——`app.js` 全靠 id 取节点 |
| 表皮 | `styles.css` 83 处 hex / 77 个唯一色值全部经 `restyle-css.ts` 收敛到令牌；`color-scheme` / `:focus-visible` / flex `gap` / 渐变 / `svh` 全部清掉 |
| 图标 | 19 个自绘 `<symbol>` sprite 换成 `data-lucide`，映射表见 `03-components.md` §20；动态插入后重跑 `CoursewareKit.renderIcons()` |
| 昼夜 | 渲染器是 `alpha:true`，画布底色由 `.viewport` 的 `--bg-cat` 决定；主题切换时用 `MutationObserver` 观察 `data-theme`，只调曝光 / 环境光强度 / 网格透明度 / 选中框颜色（取 `--accent`）。**材质本身没有硬编码颜色，不需要重做贴图** |

**保留的取舍**：仍要求 WebGL 2（three r170 不支持 WebGL1）。无 WebGL2 的机器会走 `showStartupError()` 的友好提示，左侧清单与右侧详情文字仍可读——这是有意接受的降级，不为了老显卡降级 three 版本。

**验收**：`bun scripts/check-computer-basics.ts` 覆盖该页的结构/色值/Chrome80/emoji/图标/`item.json` 无 `url`；另需在浏览器里白昼与夜间各看一遍、把 9 个部件逐个点过。
