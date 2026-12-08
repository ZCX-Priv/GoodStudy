# 计划：课件按钮失效与设计令牌泄漏修复（数制 / ASCII 及同类）

> 状态：待批准 · 起草时间 2026-12-07
> 触发问题：数制、ASCII 字符集两个课件的按钮点击无反应；按钮被改成胶囊；数制练习区“下一题”黑底看不见字。

## 1. 任务摘要

把「数制」「ASCII 字符集」两个课件里点不动的按钮修好，并彻查全部 59 个课件中**同机制的缺陷**：

| 目标 | 判定标准 |
| --- | --- |
| 按钮真的能点 | 页头两个锚点按钮点击后页面滚动到对应章节，目标章节 id 真实存在 |
| 按钮看得见 | 任一主题（浅色/夜间）下，按钮文字与背景对比度 ≥ 4.5:1，不存在 background 与 color 同色 |
| 圆角回到设计系统 | 课件的 `.cw-btn` 等共享组件恢复 kit 定义的 `--radius: 4px`，不再被课件局部令牌覆盖成 18px 胶囊 |
| 不回归 | 59 个课件浏览器加载 0 异常；Chrome 80 硬约束不被破坏 |

本次范围**只改样式与锚点、补缺失容器**，不动正文文案、不动信息架构（遵循逐字保真）。

## 2. 现状分析

### 2.1 三个已确认的直接原因

**① 锚点悬空 —— 两个课件的页头按钮点了没反应（用户报告的两处）**

迁移时章节 `id` 被改成了语义化命名，但页头 `href="#..."` 没有同步：

| 课件 | 按钮（文件:行） | 指向 | 实际章节 id |
| --- | --- | --- | --- |
| 数制 | `index.html:32` 从一个数开始 → | `#lab` | `#sync-lab` |
| 数制 | `index.html:33` 先看 8421 法 ↘ | `#bridge` | `#nibble-bridge` |
| ASCII | `index.html:32` 开始学习 → | `#learn` | `#char-experiment` |
| ASCII | `index.html:33` 直达转换工具 | `#converter` | `#bidirectional` |

源站存档对照（`.cache/originals/numberbase/index.html` 的 `top/concepts/lab/weight/bridge/practice`；
`.cache/originals/ascii.html` 的 `learn/converter/chinese/quiz`）证实：改 id 时漏改 href。
浏览器实测 `document.querySelector('#lab') === null`，点击只是无效跳转，控制台无报错——所以表现为“按钮点不了”。

> 全量扫描结论：59 个课件中**只有这 2 个**存在悬空锚点。

**② 令牌泄漏 —— 数制所有按钮变成 18px 胶囊**

`resources/01-computer-basics/numberbase/assets/numberbase.css:8-9`

```css
:root {
  --radius: 18px;}
```

- `--radius` 是 `courseware-kit.css:79` 定义的**全局**令牌（4px），`.cw-btn`、`.cw-card` 等共享组件都吃它。
- 该文件内 `var(--radius)` 出现 **0 次**——这个覆盖对课件自身毫无用处，唯一效果是把 kit 的按钮撑成 18px 胶囊。
- 浏览器实测：`a.cw-btn--primary` 计算值 `border-radius: 18px`、高度 32px ⇒ 完全药丸形，与截图一致。

> 全量扫描结论：59 个课件中**只有 numberbase 一处**重定义全局令牌（`--radius`）。

**③ background 与 color 同令牌 —— 黑底黑字**

数制练习区“下一题”按钮：`numberbase.css:1667`

```css
.quiz-next { margin-top:var(--sp-3); background:var(--text); color:var(--text) }
```

`--text` 是 `#232019`（深色），于是深底深字，实测对比度 **1.0**（完全不可见）。
源站原值：`background: var(--ink); color: white`。
⇒ 迁移脚本把 `white` 也替换成了 `var(--text)`，把深底上的白字改成了黑字。

同类误替换在数制里还有 **7 处**，全是“深色块 + 白字”的场景：

| 行号 | 选择器 | 可见影响 |
| --- | --- | --- |
| L42 | `.skip-link` | 跳转链接出现时黑底黑字 |
| L590 | `.key-insight` | “关键发现”整块深色面板文字消失 |
| L907 | `.method-tabs button.active` | 位权法/8421 法切换的选中标签文字消失 |
| L1103 | `.control-next` | 演示区的“下一步 →”按钮文字消失 |
| L1288 | `.demo-badge-dark` | 深色徽标文字消失 |
| L1401 | `.bridge-result` | 8421 结果框数字消失 |
| L1667 | `.quiz-next` | 练习“下一题”文字消失（用户截图 2） |
| L1761 | `.toast` | 复制提示文字消失 |

另有一处同机制：`resources/01-computer-basics/bytecode/assets/bytecode.css:273` 的 `.offset-input`（`background/color` 均为 `var(--text)`）。

### 2.2 彻查发现的其它课件缺陷（用户未提，但同机制）

**④ 数制缺 `#toast` 容器 → 3 个“复制”按钮点了抛异常**

- `numberbase.js:195-201` 的 `showToast()` 直接写 `$('#toast').textContent`。
- 源站 HTML 有 `<div id="toast">`，本地 `index.html` 里**整个 toast 元素丢失**（源站 id 集合有 `toast`，本地没有）。
- 实测：点三个 `.mini-copy` 复制按钮均抛 `Cannot set properties of null (setting 'textContent')`，用户看到的是“点了没反应”。

**⑤ gui 课件初始化 TypeError → 部分按钮死绑（现代浏览器也复现）**

- `resources/01-computer-basics/gui/assets/gui.js:76`：`$('#helpButton').onclick=...`、`$('#topHelp').onclick=...`、`$('#breadcrumbCurrent')`。
- HTML 里这三个 id 都不存在（只有 `helpMenu/helpDialog/helpTitle`）。
- 浏览器实测控制台：`TypeError: Cannot set properties of null (setting 'onclick') at gui.js:76:20`。
- 后果：该行之后的绑定全部未执行，帮助按钮、视图切换等交互失效。

**⑥ Chrome 80 阻断：ascii 整页脚本崩溃（最严重，被“两个按钮”掩盖）**

- `ascii.js` 里 13 处 `replaceChildren()`，该 API 是 **Chrome 86+**；`_shared/polyfill-at.js` 只补 `Array.prototype.at`，没补它。
- `ascii.js:75` 在 IIFE 顶层调用 `updateHero()` → `renderBits()` → `ascii.js:30` `container.replaceChildren()`。
- 用内存服务模拟 Chrome 80（删除 13 个新 API）实测：
  `ERROR@ascii.js:30 Uncaught TypeError: container.replaceChildren is not a function`
  ⇒ IIFE 从第 75 行中断，**其后所有 addEventListener 都没绑上：字符输入、ASCII 全表、双向转换、编码实验、练习判分、乱码修复全部失效**。
- 现代 Chrome 正常，所以本机看不出来；一旦在机房 Win7/Chrome 80 上跑，ASCII 整页都是死的。

**⑦ Chrome 80 阻断：hardware 局部**

- `resources/01-computer-basics/hardware/assets/hardware.js:59` `$('detail-functions').replaceChildren(...)` —— 点击功能项时抛错，面板不渲染。
- 该课件已引 `polyfill-at.js`，但 `replaceChildren` 无 polyfill。

### 2.3 体检结论汇总（59 个课件）

| 缺陷类型 | 命中课件数 | 课件 |
| --- | --- | --- |
| 悬空锚点（按钮点了没反应） | 2 | numberbase、ascii |
| background/color 同令牌（完全不可见） | 2 | numberbase（8 处）、bytecode（1 处） |
| 全局令牌泄漏（按钮胶囊） | 1 | numberbase |
| 缺容器导致点击抛异常 | 1 | numberbase（`#toast`） |
| 缺失 id 导致初始化 TypeError | 1 | gui |
| Chrome 80 阻断 API | 2 | ascii（致命）、hardware（局部） |
| 夜间主题对比度 < 2.2 | 34 处 / 8 个课件 | ascii、bytecode、cmdweb、gui、keyboard、numberbase、8086game |
| 运行时加载异常（现代 Chrome） | 1 | gui |

其余 51 个课件加载无异常、无悬空锚点。

### 2.4 已排除的“疑似问题”

- `mdeditor` 用了 15 处 `.at()`，但已引 `polyfill-at.js`，Chrome 80 下可用。
- 各课件 JS 里出现的 `??=`/`||=` 命中全部来自 `courseware-kit.js` **文件头注释**（说明“不要用”），剥注释后为 0 处，不是真缺陷。
- 全量 59 个课件逐个加载，除 gui 外无控制台异常。

## 3. 涉及的文件 / 模块

**必改**

| 文件 | 位置 | 改动 |
| --- | --- | --- |
| `resources/01-computer-basics/numberbase/index.html` | L32、L33 | 锚点改为 `#sync-lab`、`#nibble-bridge`；补 `<div class="toast" id="toast">` |
| `resources/01-computer-basics/numberbase/assets/numberbase.css` | L8-9、L42、L590、L907、L1103、L1288、L1401、L1667、L1761 | 删 `--radius: 18px` 覆盖；8 处 `color:var(--text)` → `var(--accent-fg)` |
| `resources/01-computer-basics/ascii/index.html` | L32、L33 | 锚点改为 `#char-experiment`、`#bidirectional` |
| `resources/01-computer-basics/ascii/assets/ascii.js` | 13 处 `replaceChildren` | 改为兼容 Chrome 80 的写法（见 §4.4） |
| `resources/01-computer-basics/bytecode/assets/bytecode.css` | L273 | `.offset-input` 文字色改 `var(--accent-fg)` |
| `resources/01-computer-basics/gui/assets/gui.js` | L70、L76 | 对缺失 id 加空判断，或补上对应元素 |
| `resources/01-computer-basics/hardware/assets/hardware.js` | L59 | 同上，改为兼容写法 |

**可能改（待确认，见 §7 决策）**

| 文件 | 原因 |
| --- | --- |
| 各课件 `assets/*.css` | 若确认要统一按钮圆角到 4px，需批量收口 `.btn/.filter-btn/.quiz-option` 等自定义按钮 |
| `resources/_shared/polyfill-at.js` | 若选择用垫片方案修 `replaceChildren`，需在此补 `Element.prototype.replaceChildren` |
| `docs/05-chrome80.md` | 补充 `replaceChildren/replaceWith` 到禁用清单（当前文档只列了 at/hasOwn/replaceAll/structuredClone/逻辑赋值） |

## 4. 分步执行方案

### 4.1 修锚点（最优先，用户直接可见）

1. 数制 `index.html:32` `#lab` → `#sync-lab`（源站 lab = “换一个数，三种表示一起变”）。
2. 数制 `index.html:33` `#bridge` → `#nibble-bridge`（源站 bridge = 4 位一组互译）。
3. ASCII `index.html:32` `#learn` → `#char-experiment`（本地第一个学习章节）。
4. ASCII `index.html:33` `#converter` → `#bidirectional`（“编码与解码，互相验证”）。
5. 用脚本复查：所有课件 `href="#x"` 的 x 必须存在于同文件 id 集合（当前仅这两个课件不合格）。

### 4.2 删令牌泄漏，恢复方形按钮

删除 `numberbase.css` 第 8-9 行的 `:root { --radius: 18px; }`。
文件内 `var(--radius)` 用量为 0，删除对课件内部零影响，`.cw-btn` 回到 kit 的 4px。
（若确认还要统一自定义按钮圆角，见 §7。）

### 4.3 修 9 处黑底黑字

**只改文字色是错的。** `--text` 浅色主题是深色 `#232019`、夜间是**浅色** `#dedcd6`：

- 浅色主题：深底 + 深字 → 看不见；
- 夜间主题：浅底 + 白字 → 照样看不见。

所以必须把「反色面板」的底色与前色同时固定。三个候选（需拍板，见 §7）：

| 方案 | 写法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A 新增反色令牌（推荐）** | kit 加 `--ink-panel:#232019`、`--ink-fg:#ffffff`（昼夜同值），课件写 `background:var(--ink-panel); color:var(--ink-fg)` | 语义清晰、符合「颜色只走令牌」、观感与源站 ink 一致 | 改共享 `courseware-kit.css`，新增 2 个令牌并登记 `docs/01-tokens.md` |
| B 复用仿真常量 | `background:var(--sim-bg); color:var(--accent-fg)` | 零新增令牌，昼夜恒深底白字 | `--sim-*` 在 `docs/01-tokens.md §12.3` 明确是「仿真型课件专用」，普通课件借用属越界 |
| C 改用强调色 | `background:var(--accent-fill); color:var(--accent-fg)` | 昼夜对比度都达标（≈8:1） | 深色块变蓝块，偏离源站 ink 黑，观感变化最大 |

推荐 A：只有它既修好昼夜两种主题，又不改变原有「深色块」视觉。

### 4.4 修 Chrome 80 阻断

**ascii.js 的 13 处 `replaceChildren`**，两选一：

- 方案 A（推荐，改动最小）：把 `container.replaceChildren(...)` 换成 `while (container.firstChild) container.removeChild(container.firstChild)` 抛出的公共小函数，或直接用 `textContent = ''` 清空 + 逐个 `append`。
- 方案 B：在 `_shared/polyfill-at.js` 里补 `Element.prototype.replaceChildren` 垫片，全项目通用。

选 A 的理由：`replaceChildren` 只在 ascii.js 出现（hardware 另有 1 处），垫片会扩大共享文件的责任面；且 `replaceChildren()` 在 13 处里多数是空参调用，改成 `textContent=''` 语义完全等价。

**hardware.js:59**：`$('detail-functions').replaceChildren(...)` 同样处理。

### 4.5 补 `#toast` 容器

在 `numberbase/index.html` 末尾（`</body>` 前，与 ascii 一致的位置）补：

```html
<div class="toast" id="toast" role="status" aria-live="polite"></div>
```

`.toast` 样式已存在于 `numberbase.css:1761`，同时该行也会被 §4.3 修好文字色。

### 4.6 修 gui 初始化崩溃

`gui.js:76` 的 `$('#helpButton')`、`$('#topHelp')`、`gui.js:70` 的 `#breadcrumbCurrent` 在 HTML 中不存在。

二选一（执行时按实际 DOM 判断）：
- 若设计上仍需要帮助入口 → 在 HTML 中补上对应按钮（含 `helpDialog` 关联）。
- 若迁移后已由其他入口替代 → 在 JS 中对 `null` 加保护，避免中断后续绑定。

倾向先做保护（不新增 UI，符合“不改信息架构”），并在 `gui.js` 里确认第 76 行之后还有哪些绑定被牺牲。

### 4.7 回归验证

- 59 个课件逐个加载，控制台 0 异常（当前 gui 1 条）。
- 用模拟 Chrome 80 的内存服务再跑一遍，确认 ascii/hardware 0 异常。
- 两个课件的按钮逐个点击实测。

## 5. 验收方式

工程任务，用可执行检查：

1. **锚点**：脚本断言每个课件的 `href="#x"` 都能找到同 id 元素 ⇒ 期望 0 例外。
2. **按钮可点**：在浏览器里点击数制/ASCII 页头两个按钮，`window.scrollY` 变化且目标 section 进入视口。
3. **可见性**：对全部课件 CSS 做对比度断言，`background`/`color` 同令牌的情况 ⇒ 期望 0 处；按钮文字对比度 ≥ 4.5:1。
4. **圆角**：浏览器读取 `a.cw-btn--primary` 的 `border-radius` ⇒ 期望 4px。
5. **Chrome 80**：模拟环境（删除 replaceChildren/at/replaceAll/hasOwn/structuredClone 等 13 个 API）下加载 ascii、hardware ⇒ 期望 0 异常。
6. **不回归**：59 个课件加载控制台 0 异常；`bun run build` 通过（`tsc --noEmit` + vite build）。

## 6. 假设与决策

| # | 假设/决策 | 依据 |
| --- | --- | --- |
| 1 | 章节 id 已是新命名体系，**改 href 而不是改 id** | 宿主侧栏 `resources-plugin.ts` 的 `parseChapters` 依赖现有章节 id 生成导航，改 id 会连带影响侧栏锚点与已打开的标签定位 |
| 2 | 反色面板必须同时固定底色与前色（见 §4.3 方案 A） | `--text` 在夜间会翻转成浅色，只改文字色会在夜间变成浅底白字，仍不可见 |
| 3 | 删 `--radius: 18px` 而非改写为局部令牌 | 该文件 `var(--radius)` 用量为 0，覆盖纯属泄漏；改为局部名会让 `.cw-btn` 依旧吃 kit 的 4px，效果相同但多一层无意义变量 |
| 4 | `replaceChildren` 用改代码而非垫片 | 只在 2 个文件出现，改代码不扩大共享文件责任面 |
| 5 | 不重排 CSS、不动文案 | 沿用项目既有规范：最小 diff、正文逐字保真 |
| 6 | 复制按钮保留 toast 反馈，不改成 `alert` | 与 ascii 保持一致，且 `numberbase.css` 已写好 `.toast` 样式 |

## 7. 待用户确认的决策点

| 问题 | 选项 | 影响面 |
| --- | --- | --- |
| 按钮圆角目标值 | (a) 只删数制的 18px 泄漏，`.cw-btn` 回到 kit 的 **4px**；(b) 进一步把各课件自定义按钮（`.btn/.filter-btn/.quiz-option`，现为 10px / 50% / 8px）统一收口到 4px | (a) 改 1 行；(b) 改约 21 处、涉及 8 个课件，改动面明显变大，且偏离源站原设计 |
| 夜间主题对比度问题（34 处，`--accent-soft` 底 + `--accent-fill` 字，对比度 1.37） | (a) 本次不动，单独排期；(b) 一并修 | (b) 需调整夜间令牌或逐处改选择器，属于设计系统层改动，容易牵连全局观感 |
| 数制“检查答案”按钮现用 `--danger`（砖红） | (a) 保持；(b) 改为 `--accent-fill`（蓝） | 源站是 coral 暖色，`--danger` 在语义上表示危险操作，与“检查答案”不符 |
| 反色深色块取色（§4.3） | A 新增 `--ink-panel`/`--ink-fg`；B 复用 `--sim-*`；C 改用 `--accent-fill` | A 改共享样式表 + 2 个令牌；B/C 只改课件 |

## 8. 风险点与注意事项

- **ascii.js 改动风险最高**：13 处 `replaceChildren` 都在渲染函数里，改错会让 ASCII 表/位图渲染错乱。必须逐处比对“清空 + 追加”的等价性，改完在浏览器实测第 1、2、4、5 章。
- **anchor 与宿主侧栏耦合**：宿主 `parseChapters` 从 `data-title` 生成导航，改 id 会破坏侧栏定位；本方案只改 href，风险低。
- **令牌 `--radius` 是全局的**：删除覆盖后要复查数制页面里有没有依赖 18px 的元素（已确认 `var(--radius)` 用量为 0，但需目视确认 `.cw-card`、`.cw-badge` 观感变化可接受）。
- **对比度修复的连带影响**：`--text` 在昼夜主题间会翻转（深↔浅），所以“反色面板”不能只改文字色，必须底色与前色一起固定，且昼夜都实测一遍。
- **Chrome 80 模拟的局限**：内存服务只删了 13 个已知 API，若课件用了别的新 API（如 `Element.append` 之外的新接口）不会暴露；文档 `docs/05-chrome80.md` 应同步补禁用清单。
- **不改 public 契约**：`resources-plugin.ts` 的扫描规则、`item.json` 结构都不动。

## 9. 参考资料

- 源站存档：`.cache/originals/numberbase/{index.html,styles.css,app.js,converter.js}`、`.cache/originals/ascii.html`
- 迁移产物规格：`docs/04-courseware-page.md`、`docs/06-migration.md`、`docs/05-chrome80.md`、`docs/01-tokens.md`
- 设计令牌与组件：`resources/_shared/courseware-kit.css`（L78-81 圆角、L1-80 颜色令牌）、`resources/_shared/courseware-kit.js`
- 宿主侧章节解析：`build/resources-plugin.ts` 的 `parseChapters()`
- 源站（线上对照）：https://cmd.goodstudy.fun/
