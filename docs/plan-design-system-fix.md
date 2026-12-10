# 设计系统修复计划（HexView / 标签页 hover / 窗口课件）

> 范围：用户报的三个缺陷 + 全项目「令牌语义错位」同类问题。
> 原则：颜色只走设计令牌（`docs/01-tokens.md`）；只改与缺陷相关的行，不动其它结构；Chrome 80 持续为硬约束。

## 1. 任务摘要

| # | 缺陷 | 本质 | 影响面 |
|---|---|---|---|
| 1 | HexView 白昼近黑刺眼、字符看不清；夜间字符隐身 | 常暗皮肤的色值被按「色距」误映射到随主题翻转的令牌 | `bytecode` 1 个课件 |
| 2 | 鼠标悬停当前标签页，白字变黑字 | CSS 特异性：`.tab:hover`(0,2,0) 压过 `.tab--active`(0,1,0) | 宿主 `src/styles/app.css` |
| 3 | 「窗口」课件与源站完全对不上 | 迁移时把应用型单页拆成 `cw-page` 三章并删掉侧栏/顶栏，但 JS 一行未改 → 运行时崩溃 | `gui` 1 个课件 + 迁移规范 |
| 4 | 同类问题（用户要求一次修完） | `background: var(--text)` + `color: var(--text)` 前后景同色 | 另 3 个课件 12 处 |

## 2. 现状分析与根因（均为一手证据）

### 2.1 HexView 配色

原站 `bytecode.html` 是常暗皮肤：

```
--bg:#0b0f14  --panel:#11161d  --border:#27303c  --text:#e6edf5  --muted:#8b98a9
.byte{color:#cdd8e5}   .ascii-char{color:#a9c6b9}   .hex-header{background:#0e1319;color:#718096}
```

令牌化时用 `.cache/analysis/bytecode.varmap.json` 做了同名映射，`--text`（原义：**浅色前景**）落到设计令牌 `--text`（白昼近黑 / 夜间浅色），`--panel`（深底）落到 `--bg-card`；直接色值则由 auto-map 按「颜色距离」匹配，于是 `#cdd8e5`（浅色文字）被匹配成 `--border`（浅灰描边）、`#0e1319`（深底）被匹配成 `--text`。

实测（dev，`resources/01-computer-basics/bytecode/index.html`）：

| 主题 | `.viewer-toolbar` 背景 | `.hex-header` 前景 | `.byte` 前景 / 面板底 |
|---|---|---|---|
| 白昼 | `rgb(35,32,25)` 近黑 → 刺眼 | `#9a9589` 灰 | `#d8d4ca` / `#ffffff` → **几乎不可见** |
| 夜间 | `rgb(222,220,214)` 浅白 | `#6a6760` 灰 | `#33363d` / `#2c3037` → **完全隐身** |

同一批误用还有 9 处硬编码 `rgba()`（`bytecode.css:45/186/192/212/344/350/376/437/449/470`）。

### 2.2 标签页 hover

`src/styles/app.css`：`.tab:hover{color:var(--text)}`（L339）写在 `.tab--active{color:var(--tab-active-fg)}`（L344）**之前**，且特异性高一级（伪类让 0,1,0 → 0,2,0 胜出）。白昼 `--text=#232019`，于是蓝底 `--tab-active:#3577cd` 上的白字被替换成近黑字。

附带问题：`.tab__close:hover` 与 `.tab--active .tab__close:hover` 用 `rgba(0,0,0,.12)` / `rgba(255,255,255,.24)`，违反「禁止硬编码色值」。

### 2.3 「窗口」课件

源站 `gui.html`（存档 `.cache/originals/gui.html`）是单页应用：

```
body > .layout(224px grid) > aside.sidebar(brand/nav-label/nav×4/本章路径×3/进度卡/使用指南)
                            + main > header.topbar(面包屑/本地徽章/帮助/头像)
                                   + .content(eyebrow/hero/lab/bottom-section)
```

本地 `resources/01-computer-basics/gui/index.html` 被改成 `cw-page` + 3 个 `cw-chapter`，侧栏 `.sidebar` 与顶栏 `.topbar` 整体删除（`.layout/.sidebar/.main/.topbar/.avatar` 在 `gui.css` 中已 0 命中），`nav` 与 `.progress-card` 被塞进第 2 章。

`gui.js` 与源站内联脚本的函数体逐字一致（`setView/renderOverview/renderGlossary/jumpLesson/...` 全部相同，仅多一段文件头注释），但第 76 行 `$('#helpButton').onclick=...` 依赖已被删除的元素：

```
TypeError: Cannot set properties of null (setting 'onclick')
  at resources/01-computer-basics/gui/assets/gui.js:76:20
```

崩溃点在初始化之前，因此 `hydrateIcons()` 未执行 →`[data-icon]` 35 个全空、`#inspector` 空白、时钟/进度/视图渲染全部未跑。实测 `iconsRendered: 0/35`，页面只剩空壳。

根因是**分类错误**：`docs/06-migration.md` §4.1 把「窗口 GUI」当成「教学长页」拆章，而它属于「应用型全屏工具」（同类的 `cmdweb`/`bytecode`/`mdeditor`/`hardware` 都用 `body.cw cw-app`，只有 gui 用 `body.cw`）。

### 2.4 同类问题（全项目扫描）

按「属性 × 令牌」精确分类（排除装饰性用法）：

| 类别 | 数量 | 性质 | 处置 |
|---|---|---|---|
| A 文字用描边色 `color:var(--border*)` | 5 | 隐字 | 修 3（已含 HexView）+ keyboard 1 + vlookup 1 |
| B-掩码 `background:var(--text)` + `color:var(--bg-main)` | 9 | 自洽（反色块），可读 | 不改 |
| B-同色 `background:var(--text)` + `color:var(--text)` | 8 | **完全隐身** | numberbase 必改 |
| B-偏色 `background:var(--text)` + `color:var(--warn-soft)` | 1 | 夜间隐身 | numberbase 改 |
| B-其余（HexView 面板、gui 遮罩） | 6 + 2 | 昼夜反转 | 随 2.1 / 2.3 一并改 |
| C `background:var(--border*)` | 25 | 轨道/分隔线/连线，合理 | 不改 |
| D `border*:var(--text)` | 566 | 描边用了文字色，视觉可接受 | 不改 |

numberbase 实测（前后景同色，两种主题都隐身）：

| 选择器 | 白昼 color / bg | 夜间 color / bg |
|---|---|---|
| `.key-insight` | `rgb(35,32,25)` / 同值 | `rgb(222,220,214)` / 同值 |
| `.quiz-next` | 同上 | 同上 |
| `.method-tabs button.active` | 同上 | 同上 |
| `.demo-badge-dark` | 同上 | 同上 |

## 3. 修复方案

### 3.1 HexView（`resources/01-computer-basics/bytecode/assets/bytecode.css`）

改为「跟随主题的查看器」——白昼浅面板深字，夜间深面板浅字；只换令牌值与清掉硬编码，不动布局。

| 行 | 选择器 | 现值 | 改为 |
|---|---|---|---|
| 152 | `.btn:hover` | `background:var(--text)` | `var(--hover)` |
| 165 | `.btn.primary` | `color:var(--text)` | `var(--accent-fg)` |
| 263 | `.viewer-toolbar` | `background:var(--text)` | `var(--bg-side)` |
| 280 | `.offset-input` | `background:var(--text);color:var(--text)` | `var(--bg-input)` / `var(--text)` |
| 303 | `.hex-header` | `background:var(--text);color:var(--text-faint)` | `var(--bg-side)` / `var(--text-dim)` |
| 366 | `.byte` | `color:var(--border)` | `var(--text)` |
| 389 | `.ascii-char` | `color:var(--border-strong)` | `var(--text)` |
| 394 | `.ascii-char.non-printable` | `color:var(--text-dim)` | 保留（保持压缩点与正文的层次） |
| 397 | `.selected` | `color:var(--text)!important` | `var(--accent-fg)` |
| 414 | `.statusbar` | `background:var(--text);color:var(--text-dim)` | `var(--bg-side)` / `var(--text-dim)` |
| 470 | `.toast` | `background:var(--text);color:var(--border)` | `var(--bg-side)` / `var(--text)` |
| 471 | `.toast` 同上 | — | 补 `border:1px solid var(--border)` |
| 45/344 | 行分隔线 | `rgba(39,48,60,…)` | `var(--border)` |
| 186/192 | `.drop-zone` | `rgba(17,22,29,.62)` / `rgba(22,31,41,.72)` | `var(--bg-cat)` / `var(--hover)` |
| 212 | `.drop-illustration::after` | `rgba(99,179,255,.08)` | `var(--border)` |
| 254 | `.viewer` 阴影 | `rgba(0,0,0,.16)` | `var(--shadow-2)` |
| 347 | `.hex-row:nth-child(even)` | `rgba(255,255,255,.012)` | 删除斑马纹（两主题都近乎不可见） |
| 350/376 | 行 hover / 字节 hover | `rgba(99,179,255,…)` | `var(--accent-soft)` |
| 437 | `.drop-overlay` | `rgba(5,10,16,.86)` | `var(--overlay)`（kit 已有该令牌） |
| 449 | `.drop-overlay>div` | `rgba(99,179,255,.05)` | `var(--accent-soft)` |
| 61/85 | `.logo` 内阴影 | `rgba(255,255,255,.04)` | 删除（无令牌可表达且无视觉价值） |

不动：`.bytecode.js`（无颜色逻辑）、虚拟滚动、`cw-app` 全屏壳、`item.json`。

### 3.2 标签页（`src/styles/app.css`）

1. 在 `.tab--active` 之后补：
   ```css
   .tab--active:hover {
     background-color: var(--tab-active);
     border-color: var(--tab-active);
     color: var(--tab-active-fg);
   }
   ```
2. `.tab__close:hover` 去掉 `rgba(0,0,0,.12)`，只保留 `opacity:1`；`.tab--active .tab__close:hover` 同样去掉 `rgba(255,255,255,.24)`。图标本身就是 `currentColor`，变亮即可，零色值。
3. 不新增令牌（`--tab-active`/`--tab-active-fg` 已能表达全部状态）。

### 3.3 「窗口」课件（完全按源站复原）

**目标形态**：`<body class="cw cw-app">` + `.layout` 双栏，结构、文案、DOM 顺序与 `.cache/originals/gui.html` 逐字一致，只把样式换成令牌。

1. **重建 `index.html`**：以源站 body 为模板，替换头尾
   - `<link courseware-kit.css>` + `<link assets/gui.css>` + `<script theme-boot.js>` + 末尾 `courseware-kit.js` + `assets/gui.js`
   - `body` 由 `<body>` 改 `class="cw cw-app"`
   - 清掉 4 处内联样式：`style="color:#80a26b"`（品牌点）、`style="margin-left:auto"`、`style="font-size:9px;opacity:.6"`（练习数角标）、`style="width:0%"`（进度条初值）→ 前三个转类名 + 令牌，最后一个改为 CSS `width:0` 初值
   - 保留 `<noscript>` 原文
   - **不再有** `cw-page`/`cw-head`/`cw-chapter`/`knowledge-cards`/`bottom-section` 包裹层
2. **重生成 `gui.css`**：
   ```
   bun scripts/restyle-css.ts --slug gui --src .cache/analysis/gui.css \
     --out resources/01-computer-basics/gui/assets/gui.css \
     --varmap .cache/analysis/gui.varmap.json
   bun scripts/postprocess-css.ts
   ```
   `--varmap` 已正确（`ink→text / paper→bg-main / line→border / muted→text-dim / green→accent-fill`）；直接色值由 auto-map 按色距匹配，必然重现错误，须逐个核对：
   - 描边类（`.toolbar`/`.statusbar`/`.divider`/`.dropdown` 的 `border`）被映射到 `--ok-soft`（淡绿底）→ 改 `--border`
   - 浅底块 `.hero-chip`/`.avatar`/`.progress-card`/`.nav button:hover` 被映射到 `--bg-side`/`--hover` → 按「卡片底 / 悬停底」归位
   - `.folder-icon{fill}`/`.window-controls` 的彩色 → `--warn`/`--danger`（关闭按钮）等语义色
   - 复核脚本报告里的 gap 清单，确认兼容层已生成（`.brand > *` 之类 margin 规则）
3. **补 cw-app 全屏壳段**（照 `bytecode.css` 末尾写法）：`.cw-app .layout{height:100vh}`、`.cw-app .sidebar{height:100vh;min-height:0}`、`.cw-app .main{overflow:auto}` 等，解决 iframe 内双滚动条。
4. **`gui.js` 不改**（与源站逐字一致，恢复结构后自动恢复功能）。`item.json` 的 `chapters:"auto"` 保留——源站无 `cw-chapter`，侧栏「窗口」自然回落为单页，符合源站形态。

### 3.4 同类问题（用户要求全部修）

| 文件 | 行 | 现值 | 改为 |
|---|---|---|---|
| `numberbase/numberbase.css` | 49 `.skip-link` | `bg:var(--text); color:var(--text)` | `bg:var(--accent-fill); color:var(--accent-fg)` |
| 同上 | 599 `.key-insight` | 同色 | `bg:var(--text); color:var(--bg-main)`（反色强调块，昼夜自洽） |
| 同上 | 910 `.method-tabs button.active` | 同色 | `bg:var(--accent-fill); color:var(--accent-fg); border-color:var(--accent-fill)` |
| 同上 | 1106 `.control-next` | 同色 | `bg:var(--accent-fill); color:var(--accent-fg)` |
| 同上 | 1163 `.general-formula` | `bg:var(--text); color:var(--warn-soft)` | `bg:var(--text); color:var(--bg-main)` |
| 同上 | 1290 `.demo-badge-dark` | 同色 | `bg:var(--text); color:var(--bg-main)` |
| 同上 | 1407 `.bridge-result` | 同色 | `bg:var(--text); color:var(--bg-main)` |
| 同上 | 1670 `.quiz-next` | 同色 | `bg:var(--accent-fill); color:var(--accent-fg)` |
| 同上 | 1769 `.toast` | 同色 | `bg:var(--bg-side); color:var(--text); border:1px solid var(--border)` |
| `keyboard/keyboard.css` | 291 `#btn-finger-hint.off` | `color:var(--border-strong)` | `color:var(--text-faint)`（禁用态仍淡但可读） |
| `vlookup/vlookup.css` | 190 `.vl-arrow` | `color:var(--border-strong)` | `color:var(--text-dim)` |
| `gui/gui.css` | `dialog::backdrop` | `background:var(--text)` | `background:var(--overlay)`（kit 已有） |

不改：ascii 5 处、hashintro 1 处（`background:var(--text)` 配 `color:var(--bg-main)`，前后景自洽，白昼深块白字即设计意图）；C/D 类装饰用法。

### 3.5 文档同步

- `docs/06-migration.md` §4.1「窗口 GUI」行改写为：**应用型：保留双栏布局与侧栏/顶栏，只换令牌，不拆章**，并注明判据（页面有自身应用导航/工具栏 → `cw-app`，不要套 `cw-page`）。
- `docs/01-tokens.md`：若 HexView 修复引入了新的组合约定（面板用 `--bg-side`、表头用 `--text-dim`），在 §12 仿真件段落补一条「查看器类面板的令牌组合」。

## 4. 涉及文件

```
src/styles/app.css                                  标签 hover（+2 条规则，-2 处 rgba）
resources/01-computer-basics/bytecode/assets/bytecode.css   HexView（约 20 处）
resources/01-computer-basics/gui/index.html         重建（源站 body 逐字复原）
resources/01-computer-basics/gui/assets/gui.css     重生成 + 语义复核 + cw-app 壳
resources/01-computer-basics/numberbase/assets/numberbase.css   9 处
resources/01-computer-basics/keyboard/assets/keyboard.css       1 处
resources/07-data-analysis/vlookup/assets/vlookup.css           1 处
docs/06-migration.md, docs/01-tokens.md             规范同步
```

不动：`gui.js`、`bytecode.js`、`item.json`、`tokens.css`（不新增令牌）、`courseware-kit.css`。

## 5. 分步执行

1. **HexView**：按 3.1 表改 `bytecode.css`；打开页面昼夜各确认一次字节/ASCII/表头/状态栏可读。
2. **标签页**：按 3.2 改 `app.css`；悬停激活标签确认仍是白字。
3. **「窗口」课件**：按 3.3 重建 HTML → 重生成 CSS → 人工复核映射 → 补 cw-app 壳；确认控制台无异常、图标全渲染、侧栏/顶栏在位、四视图切换与闯关可用。
4. **同类问题**：按 3.4 表改 4 个文件；numberbase 昼夜各验一次关键块。
5. **文档**：改 §4.1 判据与 §12 组合约定。
6. **收尾自检**：`bun scripts/check-computer-basics.ts`（Chrome80 禁用法、图标名、硬编码 hex），只看本次触及的文件是否新增 ERROR。

## 6. 验收方式

| 项 | 方式 | 判据 |
|---|---|---|
| HexView 配色 | 浏览器读计算样式 + 昼夜各 1 张截图 | `.byte` 前景与面板底不同色且对比 ≥ 4.5:1；表头/状态栏底为 `--bg-side`；`rgba(` 计数为 0 |
| 标签 hover | 悬停激活标签读 `color` | 恒为 `rgb(255,255,255)`（`--tab-active-fg`） |
| 窗口课件 | 控制台 + DOM 断言 + 截图 | 无 exception；`[data-icon] svg` 数 = `[data-icon]` 数（35/35）；`.layout/.sidebar/.topbar` 存在；`#inspector` 非空 |
| 同类修复 | 读计算样式 | 前后景不相等；numberbase 四个块昼夜均可见 |
| 兼容性 | `check-computer-basics.ts` | 无新增 ERROR（rgba 仅 WARN） |

不做的验证：不做全量课件回归、不逐页目视 60 个课件、不重复跑同一检查。

## 7. 假设与决策

1. **HexView 跟主题**（用户已选）：白昼浅/夜间深，而不是常暗终端。因此不用 `--sim-*`（那是跨主题常暗，白昼仍黑）。
2. **不新增令牌**：`--overlay`/`--bg-side`/`--bg-main`/`--accent-fill` 已能表达所有需要的语义，避免 tokens.css 与 courseware-kit.css 双处同步风险。
3. **反色块统一表达**为 `background:var(--text) + color:var(--bg-main)`：昼夜自动反转且永远可读，是项目里 ascii/hashintro 已有的写法，保持全局一致。
4. **窗口课件零改 JS**：源站脚本是唯一事实源，恢复 DOM 即恢复功能；不为了迁就错误结构去加判空（那会掩盖问题）。
5. **`cw-app` 判据**：课件自带应用级导航/工具栏（侧栏、顶栏）→ 应用型全屏壳；只有「正文分章阅读」的教学页才套 `cw-page`。
6. **同类问题按「是否产生隐字」分级**：前后景同色（必改）、夜间偏色（必改）、自洽反色块（不改）、装饰性描边/轨道（不改）。用户选「全修」= 修前两类 + A 类，不误伤 C/D 类。

## 8. 风险与注意事项

| 风险 | 说明 | 应对 |
|---|---|---|
| 重生成 `gui.css` 会覆盖历史手工修补 | restyle 脚本按源 CSS 全量重写 | 重生成后对比 `git`（无仓库）→ 先备份到 `.cache/backup/`；只保留令牌化结果与兼容层 |
| auto-map 按色距仍会误判 | 源站 149 种色值，浅色文字/浅色底都接近 `--border` | 生成后按 3.3 第 2 步清单逐项核对，重点查 `color:var(--border*)`、`border:var(--ok-soft)` |
| 恢复双栏后视觉拥挤 | 宿主 320px 侧栏 + 课件 224px 侧栏 | 保留源站 `@media(max-width:1200px/1000px/760px)` 规则；窄屏由 iframe 宽度自然触发 |
| 侧栏「窗口」从 3 章变 1 页 | 源站无章节 | 属预期（用户已确认「完全按源站复原」） |
| 拖拽遮罩用 `--overlay` | kit 中白昼 `rgba(20,18,16,.55)`、夜间 `rgba(0,0,0,.68)` | 该令牌本就用于模态遮罩，语义匹配 |
| Chrome 80 | 新写 CSS 不得用 `:is()`/`gap`(flex)/`color-mix` | 规则只用单类选择器 + 已有兼容层写法 |

## 9. 参考资料

- 源站存档：`.cache/originals/gui.html`、`.cache/originals/bytecode.html`
- 令牌化产物：`.cache/analysis/gui.css`、`gui.varmap.json`、`gui.analyze.md`、`gui.restyle-report.md`、`bytecode.varmap.json`
- 设计令牌：`src/styles/tokens.css`、`resources/_shared/courseware-kit.css`
- 规范：`docs/01-tokens.md`（§12 仿真件）、`docs/04-courseware-page.md`、`docs/05-chrome60.md`、`docs/06-migration.md`（§1 页壳对照、§4.1 分类表）
- 工具：`scripts/restyle-css.ts`（`--varmap`/`--invert-blocks`）、`scripts/postprocess-css.ts`、`scripts/check-computer-basics.ts`
