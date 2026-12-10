# 计划 · 侧栏图标尺寸 / 去掉点击焦点框 / 合集默认打开第一项

> 状态：**待确认**（规划阶段，未改动任何实现文件）
> 范围：宿主壳层（`src/`），不触碰 `resources/**`、`build/**`、`scripts/**`。
> 前置：上一轮（品牌图标 + 手风琴 + favicon）已完成并验收通过。

---

## 1. 任务摘要

| # | 需求 | 目标 |
|---|---|---|
| 1 | 侧栏图标「小得别扭」 | 图标改为**正方形**，边长 = 右侧「主标题 + 副标题」文字块的**总高度**（44px），与文字块精确等高 |
| 2 | 点击任何项不出现高亮框 | 去掉点击后的 **focus 描边**（`.card__main:focus` 的 2px outline）；**保留**「当前章节」蓝框（`.card--current`）——已确认 |
| 2b | 点击合集展开并打开第一项 | 点合集卡片 → 展开 + 打开**第一项**；若该课件已有打开的章节 → 直接打开**那一章**（不重置到第一章） |

---

## 2. 现状分析

### 2.1 图标为什么显小（已计算）

当前 `src/styles/app.css:59-63` 图标 22×22，而它右边是两行文字：

| 元素 | 字号 | 行高 | 高度 |
|---|---|---|---|
| `.sidebar__title`（`app.css:69-78`） | 17px | 继承 `body{line-height:1.5}`（`base.css:16`） | 25.5px |
| `.sidebar__subtitle`（`app.css:110-114`） | 12px | 1.5 + `margin-top:2px` | 18 + 2 = 20px |
| **文字块合计** | | | **45.5px** |

22px 图标 ≈ 文字块的一半高，视觉上就“缩在角落”。用户要求：正方形、高度与这 45.5px 一致。

### 2.2 「高亮框」其实是两套样式（已确认只拆一套）

| 样式 | 位置 | 触发 | 用户决定 |
|---|---|---|---|
| `.card--current` 浅蓝底 + 蓝边 + 4px 左侧条 | `app.css:493-507` | iframe 上报当前章节（`src/App.tsx:62-73`） | **保留**（表示“现在停在哪一章”） |
| `.card__main:focus` 2px accent outline + 1px offset | `app.css:560-564` | 鼠标点击卡片后按钮获得焦点 | **去掉** |

截图里的框是两者叠加的结果；去掉 focus 后，点击章节仍会显示 current 蓝框（这是保留项）。

其他按钮（`.card__arrow` / `.tool-btn` / `.expand-btn` / `.tab__close`）目前没有自定义 focus 样式，Chrome 点击时基本不画 UA 环；为一次性排除“点击留框”，会统一补一条 `:focus { outline: none }`。

### 2.3 点合集现在打开的是“课件主页”，不是第一项

`src/App.tsx:141-190` 的 `handleOpen`：

- 点有章节的课件（合集）→ `expandChain(id)` 展开，然后 `open({ src: target.src })`，`item.src` 解析顺序是 `url → main → 第一个可打开节点 → index.html`（`src/lib/resources.ts:157-166`）。
  - 单文件课件 `main = index.html` → 打开的是**整页顶部**，不是第一章。
- 标签已存在时 → `activate` + 若 `anchor` 非空才 `sendGoto`；合集本身 `anchor` 为空，所以只会切标签、不定位。

`src/lib/resources.ts:106-113` 已有 `firstOpenable(nodes)`（深度优先第一个可打开后代）但**未导出**；也没有“按 anchor 找节点”的工具。

`chapterMap`（`src/App.tsx:29-30`）记录 `tabId → 当前章节 anchor`，正好可用来判断“该合集是否已经有打开的章节”。

---

## 3. 涉及的文件 / 模块

| 文件 | 改动 |
|---|---|
| `src/styles/app.css` | 图标 44px；标题/副标题显式行高；删除 `.card__main:focus` 的 outline，改为统一 `outline:none` |
| `src/lib/resources.ts` | 导出 `firstOpenableNode(nodes)` 与 `findNodeByAnchor(nodes, anchor)` |
| `src/App.tsx` | `handleOpen` 前置解析打开目标（已停章节 → 否则第一项）；依赖加 `chapterMap` |
| `docs/02-layout.md` | §1.2 更新图标尺寸表（22 → 44）与“点击合集打开第一项”的交互语义 |
| `docs/plan-sidebar-refine.md` | 本计划 |

不改：`src/components/ItemNode.tsx`（结构与 current 类保持不变）、`Sidebar.tsx`。

---

## 4. 分步执行方案

### 步 1 · 侧栏图标改为与文字块等高的正方形

`app.css`：

```css
/* 文字块两条行高显式给出，确保 = 图标边长，改字时要同时改这两个数 */
.sidebar__title {
  line-height: 24px;      /* 17px 字号，约 1.41 */
}
.sidebar__subtitle {
  margin-top: 2px;
  line-height: 18px;      /* 12px 字号，1.5 */
}

/* 24 + 2 + 18 = 44 → 图标正方形 44×44，与右侧文字块精确等高 */
.sidebar__brand-icon {
  width: 44px;
  height: 44px;
  margin-right: 9px;
}
```

- 不引入 `aspect-ratio`（Chrome 88）、不用 flex `gap`。
- 图标本身 1024×1024 正方形 + `object-fit: contain`（`.brand-icon`）→ 满格显示；换成非正方形图片也只是居中留白，尺寸不变。
- 44px 图标 + 9px 间距后，标题可用宽度 = 320 − 32（内边距）− 44 − 9 = **235px** > 标题 85px，不会触发省略号。
- 整块 `.head-row` 高度从 ≈45.5px 变为 44px，头部整体高度基本不变。

### 步 2 · 去掉点击后的焦点框

`app.css` 删除 `:560-564` 的 `.card__main:focus { outline… }`，替换为：

```css
/* 教学场景以鼠标操作为主：点击条目不再留焦点框（键盘焦点提示一并取消） */
.card__main:focus,
.card__arrow:focus,
.tool-btn:focus,
.expand-btn:focus,
.tab__close:focus {
  outline: none;
}
```

- `.search__input:focus`（`app.css:146-148`，边框变 accent）保留：那是输入框的可用性提示，不是“条目的高亮框”。
- `.card--current`、`.card--open`、`.card:hover` 全部保留。
- 取舍：Chrome 80 没有 `:focus-visible`（Chrome 86 起），无法只对键盘显示焦点环，因此键盘用户也失去可见焦点。这是按你的要求做的取舍，会记进文档。

### 步 3 · 点合集 → 打开第一项（或已打开的章节）

1. `src/lib/resources.ts` 新增两个导出（`firstOpenable` 改为直接导出并重命名，保持内部调用兼容）：

```ts
/** 深度优先找第一个可打开的节点：合集点开时的默认落点 */
export function firstOpenableNode(nodes: ResolvedNode[]): ResolvedNode | null

/** 按锚点找章节节点：iframe 上报过「停在哪一章」，再点合集就回到那一章 */
export function findNodeByAnchor(nodes: ResolvedNode[], anchor: string): ResolvedNode | null
```

2. `src/App.tsx` 的 `handleOpen` 开头先解析目标：

```ts
let picked = target;
if (isResolvedItem(target) && target.nodes.length > 0) {
  const known = chapterMap[target.id] || '';
  const knownNode = known ? findNodeByAnchor(target.nodes, known) : null;
  picked = knownNode || firstOpenableNode(target.nodes) || target;
}
if (!picked.src) return;
/* 之后统一用 picked：isItem / tabId / anchor / 手风琴全部基于它 */
```

`picked` 是章节节点时：`tabId = ownerId`（仍是该课件的标签）、`anchor = 章节锚点`、`src = index.html#anchor`；标签已存在则走 `activate + pendingAnchor + sendGoto` 定位到那一章。

3. 手风琴接线不变：`picked` 是章节 → `focusLeaf`（保留父链）；`picked` 是课件本体（无章节）→ `focusLeaf` 收起其他分支。

4. 箭头按钮保持“只展开不打开”（`ItemNode.tsx:36-39` 未改）。

### 步 4 · 文档同步

`docs/02-layout.md` §1.2：

- 图标尺寸表：`.sidebar__brand-icon` 22px → **44px**，并写明“44 = 标题行高 24 + 间距 2 + 副标题行高 18，三条数值必须同步修改”。
- 交互表补一行：**点击合集 → 展开 + 打开第一项；若该课件已有打开章节 → 直接定位到那一章**；箭头仍只展开。
- 注明“条目点击不留焦点框”是有意为之（Chrome 80 无 `:focus-visible`）。

---

## 5. 验收方式

1. `npm run typecheck` / `npm run build` 通过（证明新增导出与 `handleOpen` 改造类型自洽）。
2. 浏览器实测（dev 5173，内置 Chrome 截图 + `evaluate` 度量）：
   - 图标：`icon.getBoundingClientRect()` = 44×44；`icon.height === titles.height`（都 44）；标题无省略号（`scrollWidth ≤ clientWidth`）。
   - 焦点：点击任意卡片后 `getComputedStyle(document.activeElement).outlineStyle === 'none'`；`.card--current` 仍出现（点章节后检查背景色 = `--accent-soft`）。
   - 合集打开：清空标签后点「计算机发展史」→ 标签打开、iframe 停在第一项 `#01-overview`、侧栏该项展开且第一项为 current。
   - 已有章节：点第 3 章 → 关掉其他标签 → 再点合集标题 → 回到第 3 章（`chapterMap` 命中），而不是第一章。
   - 无章节课件（如 HexView）：点开仍打开它自己（没有“第一项”可落）。
   - 箭头：点箭头只展开/收起，不新建标签、不改变当前标签。
   - 回归：手风琴（展开 A → 展开 B 自动收起 A → 再点 B 收起）仍成立。
3. 目视：白昼/夜间各看一眼侧栏头部，确认 44px 图标与两行标题视觉等高、不挤压标题。

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| D1 | 图标 = 44×44，与「标题 24px + 2px + 副标题 18px」等高 | 用户明确“正方形、高度和主+辅两个标题一致”；44 为整数且由显式行高精确推出 |
| D2 | 只拆 `.card__main:focus`，保留 `.card--current` | 用户选择 `focus_only` + `keep`；截图里的蓝框属于 current |
| D3 | 统一为 `.card__main/.card__arrow/.tool-btn/.expand-btn/.tab__close :focus { outline:none }` | “点击任何项都不要框”；这几个是侧栏/标签栏里可点击的按钮 |
| D4 | 放弃键盘焦点可见性 | Chrome 80 无 `:focus-visible`；用户偏好优先，取舍写入文档 |
| D5 | 合集打开优先级：已打开章节（`chapterMap`）> 第一项 > 课件本体 | 用户原话“如果该合集中已经有打开的章节，就直接打开那个章节” |
| D6 | 箭头仍只展开、不打开 | 项目既有约定（`ItemNode.tsx:24` 注释 + 上一轮确认），本次不改 |
| D7 | 「第一项」按深度优先取第一个**可打开**节点 | 与 `resources.ts` 现有 `firstOpenable` 语义一致；当前数据 190 个章节全部可打开 |

---

## 7. 风险点与注意事项

1. **44px 图标对标题宽度的影响**：可用宽度 235px，标题 5 字约 85px，安全；但若以后把标题改长会先触发省略号（不是溢出），可接受。
2. **焦点可见性下降**：键盘 Tab 用户在侧栏看不到焦点位置。若以后要恢复，需要 JS 区分指针/键盘（`mousedown` 打标记），本次不做。
3. **`chapterMap` 的判定边界**：只有上报过章节的课件（单文件课件 + `courseware-kit.js`）才有记录；多文件课件或远程课件点合集就是“打开第一项 / 自身”，不会误跳到别处。
4. **搜索态**：搜索会把 `nodes` 裁剪成命中项，若 `chapterMap` 里的旧章节已被裁掉 → `findNodeByAnchor` 找不到 → 退回第一项（即搜索命中的那一项）。这是合理降级。
5. **标签已存在但 `chapterMap` 为空**：会 `activate + sendGoto(第一项 anchor)`，即定位到第一章；符合“打开第一项”的字面要求，但如果用户此前手动滚到别处且未上报，位置会被带回第一章（可接受，且上报脚本存在时不会发生）。
6. **不改数据层**：`resources/**`、`item.json` 一律不动；`firstOpenable` 仅改名导出，内部行为不变。

---

## 8. 参考资料

- 源码：`src/styles/app.css:59-63`（图标）、`:69-78`/`:110-114`（两行文字）、`:493-507`（current）、`:560-564`（focus）、`src/App.tsx:137-190`（handleOpen）、`src/App.tsx:29-30,62-73`（chapterMap）、`src/lib/resources.ts:106-113`（firstOpenable）、`src/components/ItemNode.tsx:24-44`（箭头语义）
- 规范：`docs/02-layout.md §1.2`（上一轮补充的品牌图标与手风琴章节）、`docs/05-chrome60.md`（`:focus-visible` / `aspect-ratio` 禁用清单）
- 用户提供的两张截图：`C:\Users\赵晨旭\.moss\agent\attachments\image-1796520333703-jz9pxw.png`、`image-1796520369054-2kdnip.png`
