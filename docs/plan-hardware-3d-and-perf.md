# 计划 · 计算机硬件 3D 实验室迁移 + 拖拽节点图修复 + HexView/Markdown 性能修复

> 状态：待确认（规划模式产出，尚未改动任何文件）
> 日期：2026-12-06
> 涉及分类：`resources/01-computer-basics/`

---

## 1. 任务摘要

四条独立的工作线，一次交付：

| 编号 | 任务 | 目标 |
|---|---|---|
| **A** | 「计算机硬件」3D 实验室本地化 + 设计系统换皮 | `item.json` 从远程 `url` 改成真本地 `index.html`；7.79 MB 资源落地；外框与 3D 画布**都跟随昼夜双主题**；Chrome 80 可运行 |
| **B** | 「组成部件重建练习」节点图修复 | 恢复源站的树状节点几何与 SVG 连线（本地 CSS 在令牌化时丢了布局关键属性，导致节点挤在一起、连线错位） |
| **C** | HexView 性能修复 | 拖入文件卡死、向下滚动卡死。根因是**布局约束失效**导致虚拟滚动退化成「整文件渲染」 |
| **D** | Markdown 编辑器实时预览修复 | 每次击键全量 `marked.parse` + 全量 `innerHTML` + 同步 `localStorage` 写入；77 KB 文档约 104 ms/击键 |

三条不可协商的约束（延续项目既有规范）：Chrome 80 / Windows 7 可运行、令牌封闭（无硬编码色值）、课件正文一字不改。

---

## 2. 现状分析（全部为本轮实测，非推测）

### 2.1 「计算机硬件」是唯一还挂远程 url 的课件

```
resources/01-computer-basics/hardware/item.json
  { "name": "计算机硬件", "url": "https://cmd.goodstudy.fun/hardware/" }   ← 无 index.html、无 assets/
```

同分类的其余 11 个课件都已本地化（`computer_components` 13 章、`computer_components_sorting`、`cmdweb`、`bytecode`、`mdeditor` 等）。
`docs/06-migration.md` §4.1 曾明确记录「未迁移：hardware（three.js 3D 拆解）保留远程 url，原因：需本地化 7.8 MB 资源 + import map（Chrome 89+）」。

**远端资源清单（实测 content-length）**

| 文件 | 大小 | 说明 |
|---|---|---|
| `assets/computer.glb` | **6,312,144 B** | 9 个部件的真实三维模型 |
| `vendor/three.module.js` | **1,314,681 B** | three **r170**（ESM） |
| `vendor/GLTFLoader.js` | 110,272 B | |
| `vendor/OrbitControls.js` | 32,134 B | |
| `index.html` | 9,031 B | 含 19 个 `<symbol>` 图标 sprite + import map |
| `styles.css` | 13,360 B | **83 处 hex、80 个唯一色值、`color-scheme:dark`、`gap`、`:focus-visible`、1 处渐变** |
| `app.js` | 12,983 B | 交互与三维场景 |
| `parts.js` | 3,752 B | 9 个部件的文案与图标名 |
| `vendor/RoomEnvironment.js` | 3,606 B | 环境光贴图 |
| **合计** | **≈ 7.79 MB** | |

**对 A 有利的关键发现**：`app.js` 里 **0 处硬编码颜色**，`renderer` 是 `{ alpha: true }`（画布透明，底色由 CSS `.viewport` 决定）。所以「画布跟随主题」不需要改材质，只需换 CSS 视口底色 + 调 `toneMappingExposure` / 环境光强度。

**Chrome 80 风险扫描（逐文件实测）**

| 风险项 | three.module.js | GLTFLoader | OrbitControls | app.js | 结论 |
|---|---|---|---|---|---|
| `Array.prototype.at(` | **7** | 0 | 0 | 0 | 需垫片（项目已有 `mdeditor/assets/polyfill-at.js` 先例） |
| 逻辑赋值 `\|\|= &&= ??=` | 0 | 0 | 0 | 0 | 安全 |
| 静态类块 `static {}` | 0 | 0 | 0 | 0 | 安全（Chrome 94） |
| `#私有方法` | 0（命中项是 GLSL `#if (`） | 0 | 0 | 0 | 安全 |
| `.replaceAll` / `Object.hasOwn` / `structuredClone` / `findLast` / `toSorted` | 0 | 0 | 0 | 0 | 安全 |
| import map | 有（Chrome 89+） | — | — | — | **必须去掉**：把 `from 'three'` 改成相对路径 `from './vendor/three.module.js'`（静态相对 ESM 导入 Chrome 61+ 即可） |

结论：**只需 1 个 `.at()` 垫片 + 去掉 import map**，其余语法在 Chrome 80 可用。

### 2.2 「组成部件重建练习」节点图对不上 —— CSS 丢了布局属性

对比源站内联 CSS 与本地 `assets/sorting.css`，逐条实测缺失：

| 选择器 | 源站有、本地丢失 | 后果 |
|---|---|---|
| `.tree-container` | `gap: 100px` | 各「列」（层级）之间零间距，节点糊成一团 |
| `.tree-level` | `gap: 20px`、`position: relative` | 同列节点上下相贴 |
| `.operation-area` | `position: relative`、`overflow: hidden` | **绝对定位的 SVG 挂到了错误的祖先上** → 连线整体错位 |
| `.connection-svg` | `width:100%; height:100%; z-index:5` | SVG 退化成默认 300×150，线画在错误的坐标系里 |
| `.tree-node` | `min-width:180px`、`text-align:center`、`z-index:10` | 节点宽度不一、文字左对齐、被连线盖住 |

`sorting.js`（38,042 B vs 源站 37,687 B，30 个函数签名与调用计数逐项一致）**逻辑没有丢失**，坏的只是表皮几何。

### 2.3 HexView 卡死 —— 虚拟滚动退化成「整文件渲染」

`bytecode/assets/bytecode.js` 的虚拟滚动依赖 `getVisibleRows() = ceil(scrollArea.clientHeight / 30) + 1`。
但 `#scrollArea` 的**高度并没有被约束**。实测（浏览器内，打开真实的 200 KB 文件）：

```
#scrollArea.clientHeight = 384,000 px      ← 等于 spacer 高度，不是视口高度
#scrollSpace.style.height = "384000px"
渲染结果: renderedRows = 12,800 / renderedSpans = 409,600 / 文档高 384,342 px
```

即 **一次性渲染了整个文件**。flex 链路实测：

```
body.cw.cw-app  h=682px  overflow:hidden
  div.app        h=650px
    main         h=7,952px   flex:1 1 0%  min-height:auto   ← 断链点
      .viewer    h=7,803px   flex:1 1 0%  min-height:450px
        #scrollArea h=7,680px  ← 被内容撑到与 spacer 等高
```

`main` 是 column flex 的子项且 `min-height: auto`，自动最小尺寸 = 内容的 min-content 高度（spacer）→ 整条链被撑开 → `clientHeight` 巨大 → 可见行数 = 全部行数。
文件越大越慢，所以**拖入即卡死、向下滚动也卡死**（每帧重建上万行 × 32 个 span）。

### 2.4 Markdown 实时预览 —— 每击键全量重算

实测（浏览器内，`input` 事件端到端耗时）：

| 文档大小 | `marked.parse` | `innerHTML` 写入 | 合计 |
|---|---|---|---|
| 5 KB | 6.7 ms | 2.4 ms | 9.1 ms |
| 20 KB | 23.2 ms | 13.4 ms | 36.6 ms |
| 50 KB | 33.5 ms | 30.4 ms | 63.9 ms |
| 77 KB（连续 20 次输入） | — | — | **104 ms / 次** |
| 100 KB | 1,016 ms | 106 ms | 1,123 ms |

`mdeditor.js:122` 是 `editor.addEventListener('input', renderPreview)`，`renderPreview()` 内部同步执行「全量 parse → 全量 innerHTML → `saveContent()` 同步写 localStorage」。
小文档看不出问题，文档一长就变成 10 fps 级卡顿，用户感知即「预览不实时」。

---

## 3. 涉及文件 / 模块

### A · 计算机硬件（新增 + 改写）

| 路径 | 动作 |
|---|---|
| `resources/01-computer-basics/hardware/item.json` | 改写：删 `url`，加 `main: "index.html"`（保持 `chapters` 不挂，单屏应用） |
| `resources/01-computer-basics/hardware/index.html` | 新建（源站壳 + 换 `cw cw-app` 页壳、`data-lucide` 图标） |
| `resources/01-computer-basics/hardware/assets/hardware.css` | 新建（由源站 `styles.css` 令牌化重写） |
| `resources/01-computer-basics/hardware/assets/hardware.js` | 新建（由 `app.js` 改写：去 import map、图标走 `data-lucide`、主题联动） |
| `resources/01-computer-basics/hardware/assets/parts.js` | 新建（原样搬运文案，图标名映射到 lucide） |
| `resources/01-computer-basics/hardware/assets/computer.glb` | 新增二进制（6.3 MB） |
| `resources/01-computer-basics/hardware/assets/vendor/{three.module.js,GLTFLoader.js,OrbitControls.js,RoomEnvironment.js}` | 新增 |
| `resources/_shared/polyfill-at.js` | 新建（从 mdeditor 现有副本提升为共享垫片） |
| `resources/01-computer-basics/mdeditor/index.html` | 改一行：垫片改指 `../../_shared/polyfill-at.js`，删本地副本 |
| `src/lib/icons.tsx` | 追加白名单：`CircuitBoard` `Fan` `Scan` `Move` `Rotate3d` `Plus` `Minus` 等 3D 实验室用到的图标 |
| `resources/_shared/courseware-kit.js` | 由 `bun scripts/build-icon-fallbacks.ts` 重新生成 `FALLBACK_ICONS` |
| `.cache/originals/hardware/` | 新建（源站存档，用 `extract-courseware.ts --with-assets`） |

### B · 组成部件重建练习

| 路径 | 动作 |
|---|---|
| `resources/01-computer-basics/computer_components_sorting/assets/sorting.css` | 改写：恢复树/连线几何（`gap` 用子项 margin 替代）、`position:relative`、`z-index`、SVG 尺寸、`min-width`、`text-align` |
| `resources/01-computer-basics/computer_components_sorting/index.html` | 只在需要时补一层包裹元素（优先零改动） |

### C · HexView

| 路径 | 动作 |
|---|---|
| `resources/01-computer-basics/bytecode/assets/bytecode.css` | 补布局约束：`main`/`.viewer` 的 `min-height:0` + `overflow:hidden`；`.viewer` 用确定高度 |
| `resources/01-computer-basics/bytecode/assets/bytecode.js` | 见 §4.C 五处改动 |

### D · Markdown 编辑器

| 路径 | 动作 |
|---|---|
| `resources/01-computer-basics/mdeditor/assets/mdeditor.js` | 重写渲染调度（rAF 合并 + 去重 + 延迟持久化） |
| `resources/01-computer-basics/mdeditor/assets/mdeditor.css` | 可选：预览滚动位置保持 |

### 文档（规范同步，不许只改代码）

| 路径 | 动作 |
|---|---|
| `docs/06-migration.md` | 删掉「未迁移 hardware」段落，补 §8「3D 实验室迁移记录」 |
| `docs/01-tokens.md` §12 | 新增受控例外条目：3D 视口的昼夜取色（若最终确认无需新令牌则只登记用法） |
| `docs/03-components.md` §20 | 映射表补 `📁📄▶🏆🎉📖🗂🗺⌨` 的 lucide 对照（cmdweb 用）与 3D 实验室的 19 个 sprite 图标对照 |
| `docs/05-chrome60.md` | 补「`.at()` 垫片」与「import map → 相对路径」两条替代写法 |
| `scripts/check-computer-basics.ts` | 新建：仿 `check-cybersec.ts`，检查 01 分类 12 个课件的结构/色值/Chrome80/emoji/图标/`item.json` 无 `url` |

---

## 4. 分步执行方案

### A · 计算机硬件 3D 实验室（8 步）

**A1 存档源站**：`bun scripts/extract-courseware.ts hardware --with-assets` 把 `index.html` / `styles.css` / `app.js` / `parts.js` / `vendor/*` 落到 `.cache/originals/hardware/`，`computer.glb` 单独下载。
*为什么*：后续所有比对都以存档为唯一事实源；也符合项目「先存档再改造」的既有流程。

**A2 落资源**：把 4 个 vendor 文件 + `computer.glb` 复制进 `resources/01-computer-basics/hardware/assets/`。
*为什么*：本地化必须自带资源；`check-assets.mjs` 会按 content-type 校验（`model/gltf-binary`、`javascript`）。

**A3 Chrome 80 加固**（两处，机械改动）：
- 新增 `resources/_shared/polyfill-at.js`（`Array.prototype.at` 的最小实现，带「已存在则跳过」守卫），`hardware` 与 `mdeditor` 都在 `<head>` 里、所有脚本之前引入。
- 删掉 `index.html` 里的 `<script type="importmap">`，把 `app.js` 的 `from 'three'` 改成 `from './vendor/three.module.js'`。
*为什么*：import map 是 Chrome 89+，这是当初「不迁移」的两个理由之一，现在用相对路径即可绕开；`.at()` 是 three r170 唯一的语法级障碍。

**A4 换页壳**：`index.html` 从 `<html>` 到 `</body>` 重排为 `body.cw.cw-app` + `.cw-app__bar` + 三栏 grid；保留全部语义结构（`header.topbar` / `main.workbench` / `aside.parts-panel` / `section.viewer-panel` / `aside.detail-panel`）与既有 `id`（`#viewport` `#part-list` `#spread` `#detail-*` …），因为 `app.js` 全部按 id 取值。
*为什么*：应用型课件套 `cw-app` 全屏壳（`docs/01-tokens.md` §12.2），不套 1080px 的 `.cw-page`；id 不动才能保证 `app.js` 逻辑零改动。

**A5 令牌化 `hardware.css`**：按 `docs/01-tokens.md` 重写源站 83 处 hex / 80 个唯一色值：
- 外框：`--bg-card` / `--bg-cat` / `--border` / `--text` / `--text-dim` / `--accent-fill`；
- 3D 视口底色：新增 `--stage-bg`（白昼浅灰 `--bg-cat` 系、夜间 `--sim-bg` 系），**只在 `:root` 与 `[data-theme="dark"]` 各取一次值**；
- 删 `color-scheme`、`:focus-visible`（改 `:focus`）、flex `gap`（转子项 margin）、`backdrop-filter`、渐变、彩色阴影、圆角收到 `--radius-md` 以内。

**A6 图标换 lucide**：删掉 `index.html` 里 19 个 `<symbol>` sprite 与 `app.js` 的 `icon(name)` 拼 `<use>` 的做法，改成 `<i class="cw-icon" data-lucide="…">` + `CoursewareKit.renderIcons()`（动态插入后重跑）。

映射表（源 sprite → lucide）：

| sprite | lucide | sprite | lucide |
|---|---|---|---|
| `i-chip` | `Cpu` | `i-reset` | `RefreshCw` |
| `i-board` | `CircuitBoard` | `i-focus` | `Scan` |
| `i-ram` | `MemoryStick` | `i-pan` | `Move` |
| `i-fan` | `Fan` | `i-rotate` | `Rotate3d` |
| `i-gpu` | `CircuitBoard`（lucide 无 Gpu，共用） | `i-plus` / `i-minus` | `Plus` / `Minus` |
| `i-disk` / `i-ssd` | `HardDrive` | `i-label` | `Tag` |
| `i-power` | `Zap` | `i-arrow` | `ArrowRight` |
| `i-assemble` | `Layers` | `i-explode` | `Boxes` |

**A7 画布跟随主题**：`html[data-theme]` 变化时（`CoursewareKit.theme` 已有订阅能力）：
- 视口底色由 CSS 变量自动切换（`renderer` 是 `alpha:true`，无需重绘背景）；
- 光照强度：白昼 `toneMappingExposure ≈ 1.12` + 环境贴图强度 `1.0`；夜间回到源站 `1.05`。
- 部件名标签（`.canvas-label`）文字色走 `--text`，两种主题下都满足 4.5:1。
*为什么*：这是用户选定的 full-light 方案；因为材质无硬编码颜色，改的是环境强度而非材质，视觉可控。

**A8 `item.json` + 壳层文案**：删 `url`，补 `main`；`name`/`description`/`icon` 保持「计算机硬件 / 三维拆解，看清每个部件的作用 / Cpu」。

### B · 拖拽节点图（4 步）

**B1 逐条复原几何**：`.tree-container` 列间距 100px → 用 `.tree-level + .tree-level { margin-left: 100px }`（Chrome 80 无 flex gap）；`.tree-level` 行间距 20px → `.tree-node + .tree-node { margin-top: 20px }`；`.operation-area` 补 `position: relative; overflow: hidden`。

**B2 修 SVG 坐标系**：`.connection-svg { width:100%; height:100%; z-index:5 }`，`.connection-line { stroke: var(--border-strong); stroke-width: 2; stroke-linecap: round; opacity: .85 }`（源站 3px 蓝线 → 令牌描边色，符合令牌封闭；不加彩）。

**B3 节点盒**：`.tree-node { min-width: 180px; text-align: center; z-index: 10; position: relative }`；保留 `correct` / `incorrect` / `drag-over` 三态（已有，走语义令牌）。

**B4 实拖验收**：浏览器里真拖 5 层（计算机系统 → 硬件 → CPU → 运算器、存储器 → 内部存储器 → RAM），逐层截图比对「节点列间距、连线端点是否落在节点右/左边缘中点」。

### C · HexView（5 步）

**C1 修断链（根因）**：`.cw-app main { min-height: 0; overflow: hidden }`、`.viewer { min-height:0 }`、`.viewer` 的高度改成确定值（`height: calc(100vh - var(--topbar-h) - …)`），保证 `#scrollArea.clientHeight` ≈ 视口高度（约 570px），而不是 spacer 高度。

**C2 给可见行数加上限（防御第二道）**：`getVisibleRows()` 里 `Math.min(..., 200)`。即使将来布局再被撑开，也不会一次建上万行 DOM。

**C3 行 DOM 复用**：把 `drawRows` 的「整块 `replaceChildren`」改成按行池复用（同一屏内行数稳定，滚动时只改文本与 `data-byte-index`），滚动帧不再产生 GC 抖动。

**C4 降 spacer 上限 + 少一次强制布局**：`MAX_SCROLL_HEIGHT` 12,000,000 → 2,000,000（比例映射本就与像素高度无关，视觉不变，compositor 压力大幅下降）；`render()` 内把 `clientHeight` / `scrollHeight` 各读一次并缓存，避免写后读的布局抖动。

**C5 ResizeObserver 去抖**：`ResizeObserver` 回调里 `updateScrollHeight(); render();` 直接同步执行，窗口拖动时会连续触发；改成 `requestAnimationFrame` 合并 + 尺寸未变则跳过。

### D · Markdown 实时预览（3 步）

**D1 渲染调度换成 rAF 合并 + 去重**：`input` 里只置脏标记并 `requestAnimationFrame(flush)`；`flush` 里若 `editor.value === lastRendered` 直接返回。这样一次击键最多触发一次渲染，且渲染发生在浏览器空闲帧，打字本身不再被阻塞。

**D2 大文档合并窗口**：文档 > 32 KB 时改为「尾随 120 ms 防抖 + 首帧兜底」，即打字过程中不逐键重排，停手 120 ms 内一定刷新预览。小文档保持逐帧实时，用户无感。

**D3 持久化与滚动**：
- `saveContent()` 从每次击键同步写 `localStorage` 改成 400 ms 防抖 + `visibilitychange`/`beforeunload` 兜底落盘；
- 渲染前后记录并恢复 `.preview-wrap.scrollTop`，避免长文档下「预览跳回顶部」被误认为没刷新。

> D 线不做 Web Worker（Chrome 80 下 blob worker 可用但引入跨进程同步成本），也不改 `marked` 本身：根因是调度，不是解析器。

---

## 5. 验收方式

每一条都要有可复现证据，不接受「看起来好了」。

### 工程（四条线共同）

| 检查 | 命令 | 通过判据 |
|---|---|---|
| 类型 | `npx tsc --noEmit` | 0 error |
| 构建 | `npm run build` | 成功，产物无 `\|\|=` `.at(` `Object.hasOwn` `replaceAll` |
| 资源真实可达 | `node scripts/check-assets.mjs` | 全部 200 且 content-type 与扩展名一致（含 `computer.glb` 的 `model/gltf-binary`） |
| 令牌一致 | `node scripts/check-tokens.mjs` | 通过 |
| 新增分类检查 | `bun scripts/check-computer-basics.ts` | 12 个课件结构/色值/Chrome80/emoji/图标/`item.json` 无 `url` 全绿 |

### A（3D 实验室）

1. `hardware/item.json` 无 `url`，侧栏点「计算机硬件」在本机标签内打开，加载出 9 个部件的模型（`#model-status` 不再是「模型加载中」）。
2. 交互逐项点过：左键旋转、滚轮缩放、右键平移、一键装配、爆炸拆解、拆解进度滑杆 0↔100、点部件列表切换详情、`单独查看此部件`、返回整体、显示/隐藏名称。
3. 白昼 / 夜间各截一张：外框、按钮、详情面板、画布底色、部件名标签都要跟着变；文字对比度达标、无溢出。
4. `grep -c '#[0-9a-fA-F]\{3,8\}' assets/hardware.css` 结果为 0（令牌定义除外）。
5. 断网（devtools offline）刷新后仍能加载模型 → 证明真的本地化。

### B（拖拽节点图）

1. 真拖一条 4 层链，节点列间距肉眼等于 100px 量级、同列节点上下有 20px 间距。
2. 连线端点落在父节点右边框中点与子节点左边框中点；缩放到 80%/125% 仍对齐。
3. 点「检查答案」：对的位置变 `correct`、错的变 `incorrect`、结果条正确显示。
4. 截图对照源站同一层级状态（节点排布形态一致，只有配色不同）。

### C（HexView）

| 指标 | 复现步骤 | 通过判据 |
|---|---|---|
| 布局 | 打开任意文件后读 `#scrollArea.clientHeight` | ≈ 视口高度（500–650 px），**不再等于 spacer 高度** |
| 拖入不卡 | 拖入 200 KB 文件 | 首帧 < 100 ms；`#rows` 子节点数 ≈ 可见行 + 20 余量（**不是 12,800**） |
| 滚动不卡 | 连续 30 次滚到底/顶 | 单帧 < 16 ms（用 `performance.now()` 环绕 scroll 事件测量） |
| 超大文件 | 用 faked-size 文件模拟 1 GB / 5 GB | 只渲染可见行；spacer 高度 ≤ 2,000,000 px；不白屏 |
| 功能不回归 | 跳转偏移、首页/上一屏/下一屏/末尾、点击字节看详情、拖拽覆盖层 | 与原行为一致 |

### D（Markdown）

| 指标 | 通过判据 |
|---|---|
| 小文档实时 | 5 KB 文档逐键输入，预览逐帧同步（< 16 ms） |
| 大文档不卡 | 77 KB 文档连续 20 次输入，平均 < 20 ms/次（基线 104 ms） |
| 100 KB 极端 | 输入不掉帧（渲染合并到停手后）；预览在 120 ms 内更新 |
| 内容正确 | 与改动前的 `marked` 输出逐字节一致（抽样 5 段含表格/代码/链接的文档） |
| 不丢数据 | 输入后立即关标签页，重开内容还在（`visibilitychange` 兜底） |

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 本次只做「计算机硬件」3D 实验室，**外加**修复「组成部件重建练习」的节点图 | 用户问答明确；`computer_components`（13 章）不在范围内 |
| 2 | 3D 画布**一起跟随昼夜主题**（full-light） | 用户选定。可行性依据：`app.js` 零硬编码色、`renderer alpha:true`，只需换 CSS 底色 + 调曝光/环境强度 |
| 3 | 保持 **three r170 + WebGL2**，不降级 | 用户选定。代价：无 WebGL2 的机器只能看到 `showStartupError` 提示（页面已有该分支，文案保留） |
| 4 | emoji 只处理 **DOM 里能放图标的**；纯文本 emoji 原样保留；ASCII art 与 `▾/▶/↗` 排版符号不动 | 用户选定 |
| 5 | 3D 实验室按**应用型课件**（`cw-app` 全屏壳）处理，不加章节 | 单屏工具体验；`docs/01-tokens.md` §12.2 已把 `cmdweb/bytecode/keyboard/mdeditor` 列为此类，本次把 `hardware` 加入该条 |
| 6 | 19 个自绘 sprite 图标全部换成 lucide | 设计系统 §20「页面里不用自绘图标/emoji」；`lucide` 无 `Gpu`，用 `CircuitBoard` 顶替并在 §20 登记 |
| 7 | `Array.prototype.at` 垫片提升到 `_shared/`，mdeditor 改指向 | 一处定义、两个使用者；避免三个课件各存一份 659 B 副本 |
| 8 | HexView 不动虚拟滚动的**算法**，只修布局约束 + 加行池上限 | 算法本身是对的（`chunk` 缓存、`renderVersion` 防竞态、比例映射都在），坏的是「可见行数被算成全部行数」 |
| 9 | Markdown 不改 `marked`、不上 Worker | 根因是「每次击键同步全量重算」，改调度即可；换解析器或加 Worker 属于扩大改动面 |
| 10 | B 线的间距用子项 margin 而不是 flex `gap` | Chrome 80 不支持 flex `gap`（`docs/05-chrome60.md` 硬禁令） |

---

## 7. 风险点与注意事项

| 风险 | 影响 | 缓解 |
|---|---|---|
| **6.3 MB 的 `computer.glb` 进 git** | 仓库变大、clone 变慢 | 一次性入库（无 Git LFS 配置）；若后续不适，可改 `.gitattributes` 走 LFS。这是本地化的必然代价 |
| **无 WebGL2 的教室机器白屏** | 用户看到「三维视图暂时无法加载」 | 保留并美化该兜底分支的文案；页面其它 UI（部件清单、详情文字）仍可读——验收第 3 条会检查 |
| three r170 在 Chrome 80 上运行期仍可能踩未静态扫描到的 API | 运行时首屏报错 | A3 完成后立刻在真机验证一次；报错先用 `console` 定位，再决定是否补垫片 |
| **full-light 下 3D 材质发灰/发黑** | 画布变浅后金属件对比失衡 | A7 只调曝光与环境强度，不改材质；若仍失衡，退一步把视口底色收到「浅灰 + 1px 描边」而不是纯白。此项在 A 的验收里显式目视 |
| HexView `main { min-height:0 }` 可能影响 `.drop-zone` 未打开文件时的居中布局 | 空态页面可能贴顶 | C1 改完先看空态；必要时只对 `.viewer` 生效 |
| 行 DOM 复用引入状态残留（选中态、非可打印字符类名） | 点击高亮错乱 | C3 复用实现里对每次绘制重置 `class` 与 `dataset`，并把 `selected` 判定保留在绘制函数内 |
| 30 天内多人改过 `sorting.css`？ | 覆盖风险 | 改前先 `git status` / `git log -1` 确认工作区干净；本计划只写 5 个选择器，不整篇重写 |
| `check-computer-basics.ts` 是新增脚本 | 可能误报（历史课件有既有例外） | 先用 `--dry-run` 只报不修，逐条判定；历史例外登记在脚本文档头，不扩大豁免面 |

---

## 8. 参考资料

**项目内**
- 设计系统速查：[`docs/README.md`](docs/README.md) · 令牌表 [`docs/01-tokens.md`](docs/01-tokens.md) · 受控例外 §12（应用型页壳 §12.2、`--sim-*` §12.3）
- 图标规范与映射表：[`docs/03-components.md`](docs/03-components.md) §20
- Chrome 80 禁令：[`docs/05-chrome60.md`](docs/05-chrome60.md)
- 迁移对照与「未迁移 hardware」原文：[`docs/06-migration.md`](docs/06-migration.md) §4.1
- 可复用脚本：`scripts/extract-courseware.ts`、`scripts/restyle-css.ts`、`scripts/postprocess-css.ts`、`scripts/build-app-page.ts`、`scripts/check-assets.mjs`、`scripts/check-cybersec.ts`（新检查脚本的模板）、`scripts/build-icon-fallbacks.ts`

**关键源码位置**
- HexView：`resources/01-computer-basics/bytecode/assets/bytecode.js`（`getVisibleRows` ≈ L141、`render` ≈ L149、`drawRows` ≈ L207）+ `assets/bytecode.css`（`.viewer` / `.scroll-area` / `.scroll-space`）
- Markdown：`resources/01-computer-basics/mdeditor/assets/mdeditor.js` L83–126（`renderPreview` / `saveContent` / `input` 绑定）
- 拖拽练习：`resources/01-computer-basics/computer_components_sorting/assets/sorting.css` L148–216（树与连线）+ `assets/sorting.js`
- 3D 实验室（远端）：`https://cmd.goodstudy.fun/hardware/` → `index.html` / `app.js` / `styles.css` / `parts.js` / `vendor/*` / `assets/computer.glb`

**外部**
- three.js r170（MIT）：`vendor/three.module.js`，`REVISION = '170'`
- lucide 图标名以 `src/lib/icons.tsx` 的 `ICONS` 白名单为准，新增走 `bun scripts/build-icon-fallbacks.ts` 生成兜底
