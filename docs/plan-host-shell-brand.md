# 计划 · 宿主壳层品牌图标 / 侧栏手风琴 / favicon

> 状态：**待确认**（规划阶段，未改动任何实现文件）
> 范围：仅宿主壳层（`index.html` + `src/`），不触碰 `resources/**`（60 个课件与 `_shared` 一律不动）。

---

## 1. 任务摘要

对宿主壳（React + Vite 单页，左侧资源树 + 标签栏 + iframe 舞台）做 6 处收口：

| # | 需求 | 落点 |
|---|---|---|
| 1 | 首页删掉「7 个分类 · 60 个课件 · 221 个页面」及其上方空行；在「交互式课件资源平台」标题**上方**放 `icon.svg` | `src/components/ContentStage.tsx`、`src/styles/app.css` |
| 2 | 侧栏「交互式课件 + 实用工具导航」整块**左侧**加 `icon.svg` | `src/components/Sidebar.tsx`、`src/styles/app.css` |
| 3 | 侧栏「共 60 个课件 · 221 个页面」用**真实统计** | 已核实为动态统计，保持并从扫描数据派生 |
| 4 | 侧栏展开改**手风琴**：展开一个自动收起其他；再点当前合集收起；点叶子条目收起其他分支但保留父链 | `src/hooks/useExpandedNodes.ts`、`src/App.tsx` |
| 5 | favicon 用 `icon.svg` | `index.html` |
| 6 | 图标自适应、固定缩放：换任何图片都不变形、不溢出、不破坏布局 | 统一 `.brand-icon` 规则 + 单一取图出口 |

目标：界面更完整（有品牌标识与 favicon），侧栏在 60 个课件规模下不再因多层同时展开而失控；图标实现与图片格式/比例解耦。

---

## 2. 现状分析

### 2.1 代码现状（已读）

| 位置 | 现状 |
|---|---|
| `src/components/ContentStage.tsx:27-38` | 首页 `div.welcome`：`.welcome__title`「交互式课件资源平台」→ `.welcome__hint`（两行提示）→ `.welcome__meta`「N 个分类 · N 个课件 · N 个页面」 |
| `src/styles/app.css:406-444` | `.welcome` 为 flex 居中列；`.welcome__hint` `margin-top:14px`；`.welcome__meta` `margin-top:22px`（= 用户说的「上方空行」） |
| `src/components/Sidebar.tsx:35-78` | `header.sidebar__head` → `.head-row`（`h1.sidebar__title` + `.tool-group` 两个按钮）→ `.sidebar__subtitle`「实用工具导航」→ `.sidebar__stat` → `.search` |
| `src/styles/app.css:31-94` | `.head-row` 为 flex space-between；`.sidebar__title` 17px；`.sidebar__subtitle` 12px / `margin-top:3px`；`.sidebar__stat` 12px / `margin-top:12px` + 上边框 |
| `src/hooks/useExpandedNodes.ts` | `manual: Record<string, boolean>` 持久化到 `localStorage['goodstudy-expanded']`；`toggle` 只增不删（同一时刻可无限多展开）、`expand`、`collapseAll` |
| `src/App.tsx:92-99` | `expandedIds` = `manual` 中为 true 的键 ∪ 搜索临时展开 `searchExpandIds` |
| `src/App.tsx:137-172` | `handleOpen`：点课件且 `target.nodes.length>0` 时 `expandNode(target.id)`，不做收起 |
| `src/components/ItemNode.tsx:24-44,80-96,139-163` | 箭头按钮 → `onToggle(id)`；卡片主体 → 可打开则 `onOpen`，否则有子节点则 `onToggle` |
| `index.html` | 无任何 `<link rel="icon">`，favicon 缺失 |
| `icon.svg`（项目根，1169 行） | `viewBox="0 0 1024 1024"`、**无 width/height 属性**、蓝色多路径图形 |
| `package.json` / `vite.config.ts` | React 18 + Vite 5，`build.target/csTarget = chrome80`，无 `public/` 目录 |

### 2.2 统计数据核实（需求 3）

用 `build/resources-plugin.ts` 的 `scanResources()` 在本机实测（只读调用，未落盘）：

```
categories = 7
items      = 60
pages      = 221
01-computer-basics  12 课件 / 52 页
02-tech-power        2 / 18
03-cryptography      6 / 16
04-assembly          9 / 31
05-malware          10 / 62
06-cybersec         16 / 23
07-data-analysis     5 / 19
```

- `src/lib/resources.ts:180-185` 的 `totalItemCount` / `totalPageCount` 就是上表的汇总，`App.tsx` 把它们传给 `Sidebar`（以及 `ContentStage`）。
- **结论：侧栏数字已经是真实统计，没有任何硬编码**，数值与实测完全一致（60 / 221）。
- 已确认的处理方式：**保持现状**，执行时不引入任何硬编码常量；仅在验收时复核「界面显示 == 扫描结果」。

### 2.3 已核实的约束

- `docs/05-chrome80.md`：禁用 flex `gap`、`inset`、`aspect-ratio`、`:is()/:where()`、`backdrop-filter`；可用 `object-fit`、`min()/clamp()`、CSS 变量。
- `icon.svg` 无 `width/height` 属性 → 不能依赖 intrinsic size，**必须由 CSS 给定宽高**，这正是需求 6 的实现要点。
- `tsconfig.json` 开了 `noUnusedLocals` / `noUnusedParameters`：删掉 `ContentStage` 的多余 props 后，`App.tsx` 的传参必须同步删除，否则编译失败。
- SVG favicon 浏览器支持（caniuse `link-icon-svg` 实测抓取）：**Chrome 80 起支持**（Chrome 4–79 不支持），与本项目「Chrome 80 + Win7」硬约束正好对齐，可放心用 SVG favicon。
- 项目根无 `public/` 目录；Vite 会处理 `index.html` 里 `<link rel="icon" href>` 指向的本地资源（若实测未被处理，见 §7 回退方案）。

---

## 3. 涉及的文件 / 模块

| 文件 | 改动性质 |
|---|---|
| `index.html` | 新增 favicon `<link>` |
| `src/lib/brandIcon.ts` | **新建**：品牌图标唯一出口（`import iconUrl from '../../icon.svg'` → `export const BRAND_ICON`） |
| `src/App.tsx` | 手风琴接线（`toggleSolo` / `expandChain` / `focusLeaf`）；删除传给 `ContentStage` 的 3 个统计 props |
| `src/hooks/useExpandedNodes.ts` | 新增 `toggleSolo` / `expandChain` / `focusLeaf`，保留 `expand`/`collapseAll` 兼容 |
| `src/components/Sidebar.tsx` | 头部结构：`.sidebar__brand`（图标 + 标题/副标题）；统计行文案不变 |
| `src/components/ContentStage.tsx` | 首页加图标；删除 `.welcome__meta` 及其 props |
| `src/styles/app.css` | 新增 `.brand-icon`、`.welcome__logo`、`.sidebar__brand/__titles`；删除 `.welcome__meta` |
| `docs/02-layout.md` | 补宿主壳层「品牌图标 + 手风琴」一节（项目规则：改组件先改文档） |
| `icon.svg`（根） | **不改**，作为唯一图片来源 |

**明确不动**：`resources/**`、`build/**`、`scripts/**`、`src/styles/tokens.css`（不新增色值）。

---

## 4. 分步执行方案

### 步 1 · 品牌图标单一出口 + 尺寸规则（满足需求 6 的地基）

1. 新建 `src/lib/brandIcon.ts`：
   ```ts
   import iconUrl from '../../icon.svg';
   /** 品牌图标的唯一取图出口：换图只换根目录 icon.svg，尺寸规则不变 */
   export const BRAND_ICON: string = iconUrl;
   ```
   `src/vite-env.d.ts` 已 `/// <reference types="vite/client" />`，`*.svg` 有类型声明，无需新增 d.ts。
2. `src/styles/app.css` 增加统一规则（**只有这一处**定义尺寸，组件不再各自写宽高）：
   ```css
   /* 品牌图标：固定方形占位 + contain，换任何比例/格式的图片都不会变形或撑破布局 */
   .brand-icon {
     display: block;
     flex-shrink: 0;
     object-fit: contain;
     object-position: center;
     max-width: 100%;
   }
   ```
3. 为什么这样能满足需求 6：
   - 宽高由**父级具体类**给定（侧栏 22×22、首页 96×96），与图片自身尺寸/比例无关；
   - `object-fit: contain` → 图不满方框时等比留白，绝不拉伸；
   - `flex-shrink: 0` → 侧栏窄到极限时图标不被压扁；`max-width: 100%` → 首页窄窗口不横向溢出；
   - 换 PNG/JPG/WebP/SVG（即使没有 viewBox）表现一致，因为布局只认 CSS 尺寸。

### 步 2 · 侧边栏头部加图标（需求 2）

1. `Sidebar.tsx` 头部结构改为（`h1` 仍是唯一标题）：
   ```tsx
   <div className="head-row">
     <div className="sidebar__brand">
       <img className="brand-icon sidebar__brand-icon" src={BRAND_ICON} alt="" aria-hidden="true" />
       <div className="sidebar__titles">
         <h1 className="sidebar__title">交互式课件</h1>
         <p className="sidebar__subtitle">实用工具导航</p>
       </div>
     </div>
     <div className="tool-group">…（两个按钮原样）</div>
   </div>
   ```
   `alt=""` + `aria-hidden`：纯装饰，避免读屏重复播报。
2. CSS：`.sidebar__brand { display:flex; align-items:center; min-width:0; }`；`.sidebar__brand-icon { width:22px; height:22px; margin-right:9px; }`；`.sidebar__titles { min-width:0; }`；`.sidebar__subtitle` 的 `margin-top` 由 3px 调为 2px（图标与两行文字竖向居中对齐）。
3. 保留 `.sidebar__title` 的 `ellipsis`，窄侧栏（320px）与收起态（width:0 + overflow hidden）都不溢出。

### 步 3 · 首页图标 + 删除占位统计（需求 1）

1. `ContentStage.tsx` 首页块改为：
   ```tsx
   <img className="brand-icon welcome__logo" src={BRAND_ICON} alt="" aria-hidden="true" />
   <div className="welcome__title">交互式课件资源平台</div>
   <p className="welcome__hint">…（原文不动）</p>
   ```
   删除整个 `<p className="welcome__meta">` → 连带删掉「上方空行」的来源（`.welcome__meta` 的 `margin-top:22px`）。
2. `ContentStageProps` 删除 `totalItems` / `totalPages` / `totalCategories`（已无使用者），`App.tsx` 第 218-226 行的对应传参同步删除（`totalItemCount` / `totalPageCount` 仍用于 `Sidebar`）。
3. CSS：`.welcome__logo { width:96px; height:96px; margin-bottom:18px; }`；`@media (max-height: 620px) { .welcome__logo { width:72px; height:72px; margin-bottom:14px; } }`（矮屏不挤压提示文字）；删除 `.welcome__meta` 规则。

### 步 4 · 侧栏手风琴（需求 4）

**语义（已与用户确认）**

- 点击合集（有子节点的 item / node）→ 展开它，同时收起其他所有分支；
- 再次点击当前已展开的合集 → 收起它（保留其父链，回到「只剩祖先展开」）；
- 点击非合集条目（叶子章节 / 无章节的可打开课件）→ 收起其他所有分支，**保留它的父级链展开**（被点条目仍在原位可见）。

**实现（`useExpandedNodes.ts`）**

- id 规则（`src/lib/resources.ts`）：`分类/item` 或 `分类/item/node/...`，用 `/` 分段，第 1–2 段即顶层 item。
- `chainOf(id)`：按段前缀生成从 item 到自身的 id 数组（`['cat/item','cat/item/node1', …]`）。
- 新增三个动作：
  ```ts
  expandChain(id)     // manual ← chainOf(id) 全 true（替换原先的“只增不删”）
  toggleSolo(id)      // manual[id] === true ? 删除 id 及其所有后代键（保留祖先） : expandChain(id)
  focusLeaf(id)       // manual ← chainOf(id) 去掉自身（只留祖先链），其他分支全部清掉
  ```
- 保留 `expand()`（`App` 其余调用点）与 `collapseAll()`（未被使用则在计划内保留，不删以免扩大 diff）。
- `App.tsx` 接线：
  - `onToggleNode` → `toggleSolo`；
  - `handleOpen`：`isItem && nodes.length>0` → `expandChain(target.id)`（替代原 `expandNode`）；其余（叶子 item / 章节 node）→ `focusLeaf(target.id)`。
- 搜索态不动：`searchExpandIds`（临时展开全部命中）仍与 `manual` 取并集，搜索期间允许出现多个展开——这是搜索的必要行为；清空搜索框后回到「单一展开链」。

**为什么不用「全局只留一个键」的粗暴写法**：深层章节必须保留 item→node 的祖先链才可见；`chainOf` 既保证手风琴语义，又不会把正在看的条目藏起来。

### 步 5 · favicon（需求 5）

1. `index.html` `<head>` 内加（放在 `<title>` 之后、主题引导脚本之前）：
   ```html
   <link rel="icon" type="image/svg+xml" href="./icon.svg" />
   ```
   `type` 必写：Chrome 靠它识别 SVG favicon；相对路径由 Vite 处理成构建产物路径（哈希化），因此根目录 `icon.svg` 仍是唯一来源，无须新增 `public/`。
2. 验收时检查 `dist/index.html` 的 href 是否被改写为真实存在的 `assets/icon-*.svg`；若 Vite 未处理（见 §7 风险），改用回退方案。

### 步 6 · 文档同步

按 `docs/README.md`「改组件先改文档」：在 `docs/02-layout.md` §1 后补一小节「宿主壳层品牌图标」，写清：
- 图标唯一来源 `icon.svg` + 唯一出口 `src/lib/brandIcon.ts`；
- 尺寸只允许在两个类里定义（`.welcome__logo` 96/72、`.sidebar__brand-icon` 22），新位置必须复用 `.brand-icon` 的 contain 规则，禁止给 `<img>` 写内联宽高；
- 手风琴展开语义（含叶子条目保留父链）与 `localStorage['goodstudy-expanded']` 的落盘约定。

---

## 5. 验收方式

工程正确性（每条都要有一次可信证据，不重复验证）

1. `npm run typecheck`（`tsc --noEmit`）通过 —— 证明 props 清理与新增 hook 类型自洽。
2. `npm run build` 通过；`dist/index.html` 中 favicon 指向的文件在 `dist` 内真实存在（`ls dist/assets/icon-*.svg`）。
3. `npm run dev` + 浏览器实测（`browser` 工具，1280×800 与 1366×768 各一次）：
   - 首页：标题上方有图标（96×96 渲染、无拉伸）、「7 个分类 · 60 个课件 · 221 个页面」消失、标题与提示之间无多余空白；
   - 侧栏：图标 22×22 位于「交互式课件 / 实用工具导航」左侧、与工具按钮同一行不换行；点「收起导航栏」后侧栏 width→0 无溢出残影；
   - 手风琴：展开 A → 展开 B（A 自动收起）→ 再点 B（B 收起）→ 点某章节（其他分支收起、其父链仍在）；
   - 统计：侧栏显示「共 60 个课件 · 221 个页面」，与 `bun` 侧扫描结果一致（已实测 60/221）。
4. favicon：`document.querySelector('link[rel="icon"]').href` 可达（fetch 200），标签页显示图标（目视）。
5. 需求 6 专项（换图不变形）：在 dev 页面控制台把两处图标的 `src` 临时替换为一张极端比例图片（例如 400×100 的 data URL，仅内存，不落盘），确认：图标框仍为 22/96 方形、图片等比留白居中、侧栏标题不被挤、首页不出现横向滚动条。
6. 目视：白昼 + 夜间各看一次首页与侧栏（夜间重点看蓝色图标在 `--bg-side #1f2126` 上的可辨识度）。

创作/观感部分（图标大小是否「合适」）以目视判断为准：侧栏图标略小于标题字高、与标题基线居中对齐；首页图标约为标题字号的 3.5 倍，视觉上不喧宾夺主。

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| D1 | 需求 3 保持现有动态统计（不改口径） | 用户确认「确认现状即可」；实测扫描值 60/221 与界面一致，`resources.ts:180-185` 无硬编码 |
| D2 | 叶子条目点击：收起其他分支，保留父链 | 用户确认选项 A；避免「刚点的条目立刻消失」 |
| D3 | 再点已展开合集 → 收起 | 用户确认；标准树控件语义 |
| D4 | 图标尺寸：首页 96px（矮屏 72px）、侧栏 22px | 侧栏标题 17px、副标题 12px，22px 图标与两行文字块等高感更自然；首页 26px 标题 × 3.5 视觉平衡 |
| D5 | 图标只用 `object-fit: contain` + 固定方框，不加圆角/底色/滤镜 | 需求 6 要求「换任何图片都不异常」；加装饰会在换图后变成新的耦合 |
| D6 | `icon.svg` 留在根目录，用 Vite 资源导入（不复制到 `public/`） | 单一来源；用户以后替换根目录文件即全站生效；`vite/client` 已提供 `*.svg` 类型 |
| D7 | favicon 用 SVG（不给 ICO/PNG 兜底） | caniuse 实测：Chrome 80 起支持 SVG favicon，与本项目硬约束对齐；Win7 上的 Chrome 80 同样在内 |
| D8 | 首页统计行整体删除，而不是改成空字符串 | 用户明确要求删除该行及其上方空行；`ContentStage` 相应删掉 3 个未用 props，避免留下死参数 |
| D9 | 不改 `tokens.css`、不新增色值 | `docs/README.md`「令牌封闭」；本次只有尺寸与结构变化 |

---

## 7. 风险点与注意事项

1. **Vite 处理 HTML 内 favicon 的不确定性**：若 `build` 后 `dist/index.html` 的 href 仍指向 `/icon.svg` 而文件不存在，回退为：把 `icon.svg` 复制到新建的 `public/icon.svg` 并改 `href="/icon.svg"`（此时根目录文件仍保留，二者需保持一致——会在回退时于文档中注明）。执行时先 `build` 看结果再决定。
2. **props 清理的连锁**：`ContentStage` 删 props 必须与 `App.tsx` 传参同批改，否则 `tsc` 直接失败；`App.tsx` 仍需 `totalItemCount/totalPageCount` 给 `Sidebar`，import 不能一起删。
3. **旧 `localStorage` 多展开状态**：老用户首次加载仍是多分支展开，任一次点击后收敛为单链（不主动清库，避免抹掉用户当前的浏览位置）。
4. **搜索与手风琴并存**：搜索态仍展开全部命中（临时态，不写 `manual`），此时视觉上不止一个展开，属预期；清空搜索后恢复单链。
5. **SVG 在 16px favicon 下的细节**：`icon.svg` 是 1024 视口的复杂图形，缩到 16px 线条（`stroke-width:2`、`non-scaling-stroke`）可能变糊。验收时目视确认；若确实不可辨，会在计划外单独提出「另出一版简化 favicon」，本轮不擅自加。
6. **夜间可辨识度**：图标主色 `#226bc7/#1c63bf` 在 `--bg-side #1f2126` 上对比偏弱；默认不动原图（需求 6 要求原样缩放），若目视不合格，再单独讨论是否对夜间只做 `filter: brightness()` 微调。
7. **不触碰的资源**：`resources/**`、`build/**`、`scripts/**` 全部只读；`docs/` 只新增本计划与 `02-layout.md` 一小节。

---

## 8. 参考资料

- `docs/02-layout.md` §1 两层布局（宿主壳层职责边界）
- `docs/03-components.md` §20 图标规范（`data-lucide`，禁 emoji）
- `docs/05-chrome80.md` §1 CSS 禁用清单（`aspect-ratio` / flex `gap` / `inset`）
- `docs/README.md` §实现的单一事实源、§三条不可协商的约束
- 源码：`src/App.tsx:92-99,137-172`、`src/hooks/useExpandedNodes.ts`、`src/components/Sidebar.tsx:35-78`、`src/components/ContentStage.tsx:27-38`、`src/styles/app.css:31-94,406-444`、`src/lib/resources.ts:180-185`
- 扫描器：`build/resources-plugin.ts`（`scanResources`）
- 兼容性：[SVG favicons | Can I use](https://caniuse.com/link-icon-svg)（Chrome 80+ 支持，实测抓取 2026-12-06）
