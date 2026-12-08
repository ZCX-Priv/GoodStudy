# 09 · 数据分析分类的五个课件

> 本文件是 `resources/07-data-analysis/` 下 5 个课件的**专属规范**，补通用规范（01–07）没覆盖的部分。
> 通用规范照旧优先：色值、字号、间距来自 `01-tokens.md`；组件来自 `03-components.md`；页壳来自 `02-layout.md`。
> 本文只登记「这一批课件特有」的东西：章节划分、旧类名映射、内联色改造、图标映射、宽版布局。

## 1. 适用范围

| 课件 | 原始来源 | 形态 | 章节 | 脚本 |
|---|---|---|---|---|
| 结构化数据介绍 | `cmd.goodstudy.fun/structuredataintro/` | 纯内容 | 6 | 无 |
| 关联合并介绍 | `cmd.goodstudy.fun/datajoin/` | 纯内容 | 7 | 无 |
| 关联合并演示 | `cmd.goodstudy.fun/datajoinprac/` | 单一工具 | 1（不挂子目录） | 25 KB |
| VLOOKUP 函数用法 | `cmd.goodstudy.fun/vlookup/` | 讲解 + 演示 | 4 | 7 KB |
| 案例练习 | `cmd.goodstudy.fun/dataanalysis/` | 应用型工作台 | 1（不挂子目录） | 161 KB + 31 KB 数据 |

**共同前提**：这 5 个课件全部本地化，`item.json` 不保留 `url`。远程形态彻底废弃。

## 2. 章节划分（`data-title` 即侧栏名称）

### 2.1 结构化数据介绍 · 6 章

| # | id | data-title | 原文来源 |
|---|---|---|---|
| 1 | `01-what` | 什么是结构化数据 | h2 + 字段/记录/值定义 |
| 2 | `02-vs-table` | 结构化数据 vs 表格 | h2 对照块 + 重要提示 |
| 3 | `03-structured-example` | 结构化数据示例 | 员工信息表 + 概念解析 |
| 4 | `04-unstructured-example` | 非结构化数据示例 | 伪表格陷阱 + 分析 |
| 5 | `05-practice` | 结构化数据练习 | 订单表 5 问 + 成绩表 3 问 |
| 6 | `06-why` | 为什么需要了解 + 总结 | h2 + 总结 |

### 2.2 关联合并介绍 · 7 章

| # | id | data-title |
|---|---|---|
| 1 | `01-scene` | 问题场景：复制粘贴解决不了什么 |
| 2 | `02-attempt` | 尝试 1：顺序恰好一致时 |
| 3 | `03-order` | 问题 1：数据顺序不一致 |
| 4 | `04-missing` | 问题 2：数据不完整 |
| 5 | `05-duplicate` | 问题 3：数据有重复 |
| 6 | `06-join` | 正确方法：关联（JOIN） |
| 7 | `07-compare` | 方法对比与结论 |

### 2.3 关联合并演示 · 1 章

`id="01-demo"`，`data-title="拖拽体验数据拼接"`。不挂子目录（同 `computer_components_sorting`）。

### 2.4 VLOOKUP 函数用法 · 4 章

| # | id | data-title | 原文来源 |
|---|---|---|---|
| 1 | `01-concept` | 函数结构与四个参数 | 公式拆解 + 参数 1–4 |
| 2 | `02-demo` | 交互演示 | 数据表格 + 参数设置 + 三步引导 + 结果 |
| 3 | `03-errors` | 常见错误与排查 | #N/A、#REF!、#VALUE! |
| 4 | `04-tips` | 实用技巧 | 原 footer 的技巧文本 |

> **唯一一处内容位置调整**：原文顺序是「数据表格 → 公式 → 参数 → 参数设置 → 演示」，本课件把**数据表格放进第 2 章与演示同屏**。理由：`runVlookup` 的高亮作用在数据表上，拆到两章后点执行高亮的是上一章看不见的表格，三步可视化失效。公式与参数的先后不动。

### 2.5 案例练习 · 1 章

`id="01-workbench"`，`data-title="案例调查工作台"`。不挂子目录。

> 单章理由：该页的左右工作区（`sidebar` + `main-area`）是**同一套运行时状态**的容器，`script.js` 用 92 个 `getElementById` 直接寻址。按视觉段落切章会把 `.workspace` 一分为二，破坏布局且触发大面积脚本失效。工具型课件保持单页。

## 3. 旧类名映射

迁移允许保留原短类名（`04-courseware-page.md` §6），但**这批课件统一改为 `cw-` 组件 + 少量页面专属类**，因为原类名语义太宽（`.section` `.container` `.icon`）且样式无法直接救活。

### 3.1 结构化数据介绍 / 关联合并介绍（纯内容页）

| 旧 | 新 | 说明 |
|---|---|---|
| `.container` | 删除 | 页壳 `.cw-page` 接住 |
| `h1` | `.cw-title`（页眉）；章节内降为 `h2.cw-chapter__title` | 全页唯一 `<h1>` |
| `.introduction` | `.cw-lead` | 导语 |
| `.section` | `section.cw-chapter` | 一章一段 |
| `.section-title` | `.cw-chapter__title` | |
| `.example-container` | `.cw-card`（含 `__head` 标题 + `__body`） | 表格容器 |
| `.table-wrapper` + `.table-title` | `.cw-table-wrap` + `.cw-card__head` | 表格标题进位卡片头 |
| `table` | `table.cw-table` | |
| `.concept-highlight` | `.cw-card` + `.cw-badge--info`「概念解析」 | |
| `.explanation-box` | `.cw-callout cw-callout--info` | 原文「重要提示 / 问题 / 分析」用 `--warn` |
| `.comparison` + `.example.structured-data` + `.example.unstructured-data` | `.cw-compare` 双栏 + `.cw-card` 两列 | |
| `.icon`（emoji 容器） | 删除，改 `data-lucide` 图标 | |
| `.conclusion` | `.cw-callout cw-callout--ok` | 总结 |
| `.reason-list` | `.cw-card` + `.cw-list-disc` | |
| `.method` / `.method-copy-paste` / `.method-join` | `.cw-compare` 两栏，头部分别挂 `--danger` / `--ok` 徽标 | |
| `.problem-highlight` | `.cw-callout--danger` 包裹的表格 | 错误结果 |
| `.solution-highlight` | `.cw-callout--ok` 包裹的表格 | 正确结果 |

### 3.2 关联合并演示

| 旧 | 新 |
|---|---|
| `.container` | `.cw-page`（宽版，见 §5） |
| `.description` | `.cw-lead` |
| `.tables-container` | `.djp-tables`（两列网格） |
| `.table-wrapper` / `.table-title` | `.djp-table` / `.djp-table__title` |
| `.drag-instruction` | `.cw-callout--info` |
| `.controls` | `.cw-row` + `.cw-btn` |
| `.result-container` / `.result-title` | `.cw-card` + `.cw-card__head` |
| `.explanation` | `.cw-card` + `.cw-list-num` |
| `table#left-table` `#right-table` `#result-table` | 类名改，**id 一个都不能动**（脚本按 id 取） |
| `.draggable` / `.droppable` | 保留原名（脚本用 `querySelectorAll` 直接选，改了要同步改脚本，收益为零） |

### 3.3 VLOOKUP

| 旧 | 新 |
|---|---|
| `.header` | `.cw-head`（页眉） |
| `.container` | `.cw-page` |
| `.panel` / `.panel-title` | `.cw-card` / `.cw-card__head` |
| `table.excel-table` | `table.cw-table.vl-table`（**保留 id `dataTable`**） |
| `.formula` / `.formula-highlight` | `.cw-pre` + `.vl-formula` |
| `.params` / `.param` | `.cw-grid--2` + `.cw-card` 四张 |
| `.controls` / `.control-group` | `.vl-controls` / `.vl-control` |
| `.visual-guide` / `.step` / `.step-number` / `.step-text` / `.arrow` | `.cw-steps` + `.vl-step` |
| `.result` / `.result-title` / `.result-value` | `.cw-verdict` + `.vl-result` |
| `.error-section` / `.error-item` / `.error-title` / `.error-solution` | `.cw-card` × 3 + `.cw-callout--warn` |
| `.footer` | 第 4 章正文（`.cw-callout`） |
| `.fa*` 图标 | `data-lucide`（见 §6） |
| `#lookupValue` `#columnIndex` `#matchType` `#runVlookup` `#resetDemo` `#resultBox` `#resultValue` 等 19 个 id | **原样保留** |

### 3.4 案例练习

**类名全部重写为 `da-` 前缀 + `cw-` 组件**，但 **92 个 id 与 34 个类选择器保持原名**（脚本按名寻址）：

| 保留原名（脚本依赖，不可改） | 允许重写 |
|---|---|
| id：`dataSources` `dataTable` `tableHeader` `searchInput` `searchBtn` `columnFilter` `filterValue` `applyFilterBtn` `clearFiltersBtn` `correlationBtn` `timelineBtn` `networkBtn` `pivotBtn` `workflowBtn` `closeWorkflowBtn` `collectionsTabs` `casesInCollection` `activeCaseInfo` `activeCaseTitle` `analysisObjectives` `analysisPanel` `analysisResults` `workflowSection` `workflowDesigner` `left-table` `right-table` `result-table` 等全部 | 类名：`.workspace` `.sidebar` `.main-area` `.data-section` `.table-container` `.table-controls` `.modal` `.modal-content` `.palette-item` `.workflow-canvas` `.workflow-node` `.node-port` `.node-icon` … 改为 `da-*` |
| 选择器依赖的类：`.source-btn` `.palette-item` `.canvas-hint` `.node-port.input` `.node-port.output` `.workflow-node` `.remove-mapping` `.original-field-select` `.close` | 这 9 个类名保持原名，只改样式 |

## 4. 内联色改造（27 处，全部必改）

运行时写死色值会绕过令牌体系，在夜间主题下变成亮块或白字白底。**统一改为 class 切换**，颜色由本课件 CSS 声明。

### 4.1 案例练习（7 处）

| 位置 | 原写法 | 改为 | 声明 |
|---|---|---|---|
| 关联结果表「关联值」列头 | `.style.background='#ffc107'` + `color='#000'` | `classList.add('is-col-match')` | `background:var(--warn-soft); color:var(--text)` |
| 主表字段列头 | `background='#007bff'` + `color='#fff'` | `.is-col-primary` | `background:var(--accent-soft); color:var(--accent)` |
| 关联表字段列头 | `background='#28a745'` + `color='#fff'` | `.is-col-secondary` | `background:var(--ok-soft); color:var(--ok)` |
| 斑马纹奇数行 | `tr.style.backgroundColor='#f8f9fa'` | `.is-alt` | `background:var(--bg-cat)` |
| 输出端口连接中 | `outputPort.style.backgroundColor='#28a745'` | `.is-port-active` | `background:var(--ok)` |
| 端口复位 | `style.backgroundColor=''` | `classList.remove('is-port-active')` | — |
| 数据源节点状态文字 | `statusElement.style.color='#007bff'` | `.is-status-busy` | `color:var(--accent)` |

### 4.2 关联合并演示（12 处）

| 位置 | 原写法 | 改为 | 声明 |
|---|---|---|---|
| 拖拽源单元格闪烁 ×2 | `backgroundColor='#ffeb3b'`（含 `boxShadow`） | `.is-source-flash` | `background:var(--warn-soft); box-shadow:0 0 16px var(--warn-soft)` |
| 闪烁复位 ×2 | `backgroundColor=''` + `boxShadow=''` | `classList.remove('is-source-flash')` | — |
| 飞入动画克隆节点 ×2 | `backgroundColor='#fff'` + `border='1px solid #ddd'` | `.is-flying` | `background:var(--bg-card); border:1px solid var(--border)` |
| 匹配成功的右表行 ×2 | `rightRow.style.backgroundColor='#c8e6c9'` | `.is-matched` | `background:var(--ok-soft)` |
| 行复位 ×4 | `style.backgroundColor=''` | `classList.remove('is-matched')` | — |

> `opacity`、`transform`、`position`、`zIndex` 这类**非颜色**内联样式保留，不影响主题。

### 4.3 VLOOKUP（8 处）

参数卡高亮：`param1..4.style.backgroundColor` 四个色（`#ffebee` `#e8f5e9` `#e3f2fd` `#fff3e0`）→ `.is-param-1/2/3/4`，分别映射 `--danger-soft` / `--ok-soft` / `--info-soft` / `--warn-soft`；复位改 `classList.remove`。

## 5. 宽版布局

`.cw-page` 默认 `max-width: 1080px`，够讲内容，不够放工具：

| 课件 | 需要的宽度 | 做法 |
|---|---|---|
| 关联合并演示 | 三张表并排，约 1120px | `assets/datajoinprac.css` 内 `.cw-page{max-width:1180px}` |
| 案例练习 | 工具面板 + 画布，≥1280px | `assets/dataanalysis.css` 内 `.cw-page{max-width:1440px}`，并允许内部横向滚动 |

**不改共享 `courseware-kit.css`**：宽版只写在这两个课件自己的 CSS 里，避免影响已交付的 3 个课件。

## 6. 图标映射

设计系统禁 emoji、禁第三方图标字体（`03-components.md` §20）。统一写 `<i class="cw-icon" data-lucide="Name" data-lucide-size="16"></i>`。

### 6.1 新增的图标（宿主白名单 + kit 兜底同步）

`ArrowRight`、`Lightbulb`、`Sliders`、`Tag`、`Wallet` — 原 FontAwesome 与 emoji 在白名单里没有对应物。
`Globe` / `Users` / `User` / `Clock` 由网络安全批次与后续加载顺序补齐，本批直接复用。

> 案例数据（`cases-data.js`）的图标字段仍是 emoji，**数据文件原样保留**；渲染时经脚本里的 emoji→lucide 映射表转换。新增案例若用到未登记的 emoji，图标会退化成 `CircleX`——这是有意的可见失败，便于发现漏映射。

### 6.2 FontAwesome → lucide（VLOOKUP，16 处）

| 原 | 新 | 原 | 新 |
|---|---|---|---|
| `fa-search` | `Search` | `fa-play-circle` | `Play` |
| `fa-table` | `Table` | `fa-redo` | `RefreshCw` |
| `fa-crosshairs` | `Crosshair` | `fa-exclamation-triangle` | `ShieldAlert` |
| `fa-th` | `Layers` | `fa-bug` | `Bug` |
| `fa-sort-numeric-up` | `Hash` | `fa-lightbulb` | `Lightbulb`（新增） |
| `fa-check-circle` | `CircleCheck` | `fa-long-arrow-alt-right` | `ArrowRight`（新增） |
| `fa-sliders-h` | `Sliders`（新增） | | |

### 6.3 emoji → lucide

| emoji | 新 | 出现位置 |
|---|---|---|
| 📊 | `Activity` | 结构化数据 vs 表格；案例练习节点图标（数据源 / 分类汇总） |
| 📝 | `FileText` | 表格形式的数据 |
| 📋 | `List` | 复制粘贴方法；节点图标（字段选择） |
| 📄 | `FileText` | 方法对比箭头右侧 |
| 🔗 | `Link` | 数据关联方法；节点图标（关联分析） |
| 🔍 | `Search` | 节点图标（数据筛选） |
| 🏷️ | `Tag`（新增） | 节点图标（修改字段名） |
| 🔢 | `Hash` | 节点图标（排序） |
| 📈 | `Activity` | 节点图标（时间线分析） |
| 🕸️ | `Network` | 节点图标（网络分析） |
| 📤 | `Package` | 节点图标（输出结果） |
| ❓ / ⚠️ | `CircleX` / `ShieldAlert` | 未知节点、未连接数据源的提示 |

> **动态插入的图标**必须在本课件脚本写入 DOM 后调用 `window.CoursewareKit.renderIcons()`，否则不渲染。加载顺序：`courseware-kit.js` → `assets/<课件>.js`。

## 7. Chrome 80 硬约束（本批需处理的量）

| 项 | 原状 | 处理 |
|---|---|---|
| flex `gap` | 30 处（案例练习 21 + VLOOKUP 7 + 两个内容页 2） | 改 `margin`；`grid` 的 `gap` 可保留 |
| `?.` 可选链 | 案例练习 17 处 | **可保留**，Chrome 80 已支持（不在禁用清单内） |
| `:is()` `:where()` `:focus-visible` `aspect-ratio` `backdrop-filter` `inset` | 0 处 | 迁移时也不得引入 |
| `||=` `??=` `&&=`、`.at()`、`Object.hasOwn`、`replaceAll` | 0 处 | 移植时不得引入 |
| 外链 CDN | VLOOKUP 引 FontAwesome 6.4.0 | 删除，改 `data-lucide` |

## 8. 页面骨架（四类课件的差异只在三处）

```html
<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>结构化数据介绍</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/structuredataintro.css">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">
  <header class="cw-head">…面包屑 / h1.cw-title / p.cw-lead…</header>
  <main class="cw-body">…section.cw-chapter…</main>
</div>
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/<课件>.js"></script>
</body>
</html>
```

1. **不用 `.cw-foot` 翻页**：宿主的侧栏已经在做章节导航，页脚再加一组「上一章/下一章」是重复导航（`02-layout.md` §1 的理由同样适用）。
2. **`theme-boot.js` 必须在 `<head>`**，否则夜间打开会闪白。
3. **`courseware-kit.js` 在业务脚本之前**，业务脚本依赖 `window.CoursewareKit`。

## 9. 迁移中顺手修掉的 4 个行为缺陷

原课件在官网上就是坏的，不是换皮引入的。因为要求「功能全量保留」，这几处必须修，否则留下来的工具点开是空的。

| # | 症状（原页同样存在） | 根因 | 处理 |
|---|---|---|---|
| 1 | 关联分析 / 时间线 / 网络 / 透视四个工具的「数据表」下拉永远只有 suspects、transactions 这类旧表名，字段下拉全空 | 弹窗里的 option 是写死的旧表名，而 cases-data.js 里的表叫 websites、victims、employees… | 脚本新增 refreshTableOptions()，打开工具时按当前案例的 dataSources 重建选项，label 仍走原来的 getTableDisplayName |
| 2 | 点「自动完成拼接」后立刻点「重置」，几秒后高亮又自己回来、飞入克隆留在页面顶部 | 原实现只清样式，不取消已排队的 setTimeout 动画回调 | 本课件脚本把动画定时器统一登记为 djpLater，重置时 djpClearTimers() 全部取消并移除克隆节点 |
| 3 | 工作流设计器里输入/输出端口是红/绿描边 | 原文件留着「添加调试样式」：style.border = 2px solid red / green | 删除调试代码，端口配色交给 CSS（输出端口 --ok，输入端口 --accent） |
| 4 | 分析工具弹窗在宽屏上贴着顶端，不居中 | 脚本用 display:block 打开弹窗，而居中依赖 flex | .modal 改 overflow:auto + text-align:center，.modal-content 用 inline-block 居中，不依赖 display 值 |

> 第 1 条会让「保留全量功能」变成空话，属于必修；第 2–4 条是可见的观感与交互缺陷。
> 四条都没有改动教学文案与数据结构，cases-data.js 逐字节原样保留。

## 10. 自检清单

- [ ] 每个 `section.cw-chapter` 有唯一 `id` 与 `data-title`
- [ ] 全页只有一个 `<h1>`（`.cw-title`），章节标题是 `h2.cw-chapter__title`
- [ ] `index.html` 引 `../../_shared/`，`assets/` 不带 `../`
- [ ] 本课件 CSS 无写死色值（令牌声明除外）
- [ ] 脚本里没有 `style.color/backgroundColor/fill/stroke =` 赋值
- [ ] 没有 emoji、没有 `fa-*`、没有 `http(s)://` 外链
- [ ] 没有 flex `gap`、没有 `inset` / `:is()` / `aspect-ratio`
- [ ] 白昼 + 夜间各开一次，弹窗、画布、结果表都可读
- [ ] 所有 `id` 与 9 个脚本依赖的类名保持原样
