# 03 · 组件规范

> 全部组件的实现都在 `resources/_shared/courseware-kit.css`，交互在 `courseware-kit.js`。
> 页面里**只用类名，不写内联样式**。类名一律 `cw-` 前缀，避免和宿主样式、旧课件残留样式撞车。

## 0. 组件总表

| 组件 | 根类 | 交互 |
|---|---|---|
| 按钮 | `.cw-btn` | — |
| 卡片 | `.cw-card` | — |
| 徽标 | `.cw-badge` | — |
| 提示条 | `.cw-callout` | — |
| 表格 | `.cw-table` | — |
| 代码 | `.cw-pre` / `.cw-code` | — |
| 步骤序列 | `.cw-steps` | — |
| 术语表 | `.cw-terms` | — |
| 图文块 | `.cw-figure` | 灯箱 |
| 双栏对比 | `.cw-compare` | — |
| 折叠面板 | `.cw-fold` | `data-kit-fold` |
| 选项卡 | `.cw-tabs` | `data-kit-tabs` |
| 翻牌 | `.cw-flip` | `data-kit-flip` |
| 测验 | `.cw-quiz` | `data-kit-quiz` |
| 拖拽归类 | `.cw-dnd` | `data-kit-dnd` |
| 结果条 | `.cw-verdict` | 由测验/拖拽写入 |
| 终端面板 | `.cw-term` | — |
| 指标卡 | `.cw-kpi` | — |
| 进度条 | `.cw-meter` | — |
| 拓扑图 | `.cw-topo` | 连线由课件 JS 绘制 |
| 拟真输入 | `.cw-field` | — |

---

## 1. 按钮

```html
<button type="button" class="cw-btn cw-btn--primary">开始练习</button>
<button type="button" class="cw-btn">查看解析</button>
<button type="button" class="cw-btn cw-btn--ghost cw-btn--sm">重置</button>
```

| 类 | 用途 |
|---|---|
| `.cw-btn` | 默认：`--bg-btn` 底 + `--border` 描边 + `--text` 字 |
| `.cw-btn--primary` | `--accent-fill` 底 + `--accent-fg` 字。**一屏最多一个** |
| `.cw-btn--ghost` | 无底无框，只有文字，用于次要操作 |
| `.cw-btn--sm` | 高度从 32px 降到 26px，字号 `--fs-sm` |

状态：`:hover` 描边变 `--border-strong`；`:focus` 必须有 `outline: 2px solid var(--accent)` 且 `outline-offset: 2px`；`:disabled` 用 `--text-faint` 且 `cursor: default`。

## 2. 卡片

```html
<section class="cw-card">
  <div class="cw-card__head">
    <h3 class="cw-card__title">冯·诺依曼工作方式</h3>
    <span class="cw-badge cw-badge--accent">主线</span>
  </div>
  <div class="cw-card__body">
    <p class="cw-prose">程序和数据以同样形式存放在同一存储器中……</p>
  </div>
  <div class="cw-card__meta">教材第 2 章</div>
</section>
```

卡片 = 1px `--border` 描边 + `--radius` + `--bg-card` 底，**默认无阴影**。`__head` 是一行 flex（标题 + 徽标同行，长标题自动换行），与 `__body` 之间用 1px `--border` 分隔线。`__meta` 是 `--fs-xs` + `--text-faint` 的角标行。

## 3. 徽标

```html
<span class="cw-badge cw-badge--ok">正确</span>
<span class="cw-badge cw-badge--warn">常见误区</span>
<span class="cw-badge cw-badge--neutral">支线</span>
```

tone 变体：`--ok` `--warn` `--danger` `--info` `--accent` `--neutral`。样式统一为 `--fs-xs`、`--radius-sm`、对应 `-soft` 底 + 对应色字、`padding: 1px 6px`。

## 4. 提示条

```html
<div class="cw-callout cw-callout--warn">
  <strong class="cw-callout__title">注意</strong>
  <p>“第五代”不是按核心器件继续往后排的结果。</p>
</div>
```

四色变体同徽标。左侧 3px 竖条 + `-soft` 底，无圆角（或 `--radius-sm`），不使用图标字体。

## 5. 表格

```html
<table class="cw-table">
  <thead>
    <tr><th>维度</th><th>大型机</th><th>超级计算机</th></tr>
  </thead>
  <tbody>
    <tr><td>追求</td><td>高可靠、高吞吐</td><td>极致浮点算力</td></tr>
  </tbody>
</table>
```

`th` 用 `--bg-cat` 底、`--fs-sm`、`--text-dim`；`td` 用 1px `--border` 下边线；单元格 `padding: var(--sp-2) var(--sp-3)`。**宽表必须包一层 `.cw-table-wrap`**（`overflow-x: auto`）——kit 里没有给 `.cw-table` 自己加 `display:block`，直接写宽表会撑破页面。

## 6. 代码

```html
<pre class="cw-pre"><code>mov ax, 0B800h</code></pre>
<span class="cw-code">RAM</span>
```

`--font-mono`、`--bg-cat` 底、`--radius`、`--fs-sm`、不换行溢出时自己横向滚。

## 7. 步骤序列

```html
<ol class="cw-steps">
  <li class="cw-steps__item">取指令</li>
  <li class="cw-steps__item">译码</li>
  <li class="cw-steps__item">执行</li>
</ol>
```

`counter` 生成的圆形序号 + 左侧连接线。**不用 flex gap**，序号与文字之间用 `margin-right`。

## 8. 术语表

```html
<dl class="cw-terms">
  <dt class="cw-terms__term">SRAM</dt>
  <dd class="cw-terms__desc">静态随机存储器，靠触发器保存数据，速度快、成本高，用作 Cache。</dd>
</dl>
```

`dt` 用 `--fs-lg` + `--accent` 色；`dd` 用 `--fs-md` + `--text-dim`，左缩进 `--sp-4`。

## 9. 图文块（灯箱）

```html
<figure class="cw-figure">
  <img class="cw-figure__img" src="../assets/img/eniac.webp" alt="ENIAC 机房" data-kit-lightbox height="260">
  <figcaption class="cw-figure__cap">图 1-1　ENIAC，1946</figcaption>
</figure>
```

带 `data-kit-lightbox` 的图片点击后在 `.cw-lightbox` 里放大；`Esc` 或点遮罩关闭。**必须给 `height`**（不能用 `aspect-ratio`）。

> 已知缺陷：关闭灯箱后焦点不会回到原图（`Lightbox.close()` 只清 `hidden` 与 `overflow`）。键盘用户在这一步会丢焦点，后续如需可补，不影响教学使用。

## 10. 双栏对比

```html
<div class="cw-compare">
  <section class="cw-compare__col">
    <h3 class="cw-compare__title">大型机</h3>
    <p>……</p>
  </section>
  <section class="cw-compare__col cw-compare__col--alt">
    <h3 class="cw-compare__title">超级计算机</h3>
    <p>……</p>
  </section>
</div>
```

grid 两列 + `--sp-4` gap；`--alt` 列底色用 `--bg-cat`。820px 以下堆叠。

## 11. 折叠面板

```html
<div class="cw-fold" data-kit-fold>
  <button type="button" class="cw-fold__trigger" aria-expanded="false">支线：为什么叫“冯·诺依曼瓶颈”</button>
  <div class="cw-fold__panel" hidden>……</div>
</div>
```

`aria-expanded` 必须随状态更新；面板用 `hidden` 属性控制，不靠 `display:none` 内联。

## 12. 选项卡

```html
<div class="cw-tabs" data-kit-tabs>
  <div class="cw-tabs__bar" role="tablist">
    <button type="button" class="cw-tabs__tab cw-tabs__tab--on" role="tab" aria-selected="true" data-tab="hw">硬件</button>
    <button type="button" class="cw-tabs__tab" role="tab" aria-selected="false" data-tab="sw">软件</button>
  </div>
  <div class="cw-tabs__panel" data-tabs-panel="hw">……</div>
  <div class="cw-tabs__panel" data-tabs-panel="sw" hidden>……</div>
</div>
```

选项卡数量 2–4。激活态用 `--accent-fill` + `--accent-fg`，与宿主标签页同一语言。

**两个属性缺一不可**：`data-tab`（在按钮上）与 `data-tabs-panel`（在面板上）值必须一一对应。少写一个不会报错，只是点标签时内容不变——`courseware-kit.js` 依赖这两个属性做匹配。

## 13. 翻牌

```html
<div class="cw-flip" data-kit-flip tabindex="0">
  <div class="cw-flip__inner">
    <div class="cw-flip__face cw-flip__face--front">
      <span class="cw-flip__no">01</span>
      <span class="cw-flip__name">第一代</span>
      <span class="cw-flip__hint">点击翻面</span>
    </div>
    <div class="cw-flip__face cw-flip__face--back">
      <span class="cw-flip__name">电子管</span>
      <p class="cw-flip__desc">1946–1957，体积大、功耗高</p>
    </div>
  </div>
</div>
```

3D 翻转用 `transform: rotateY(180deg)` + `backface-visibility: hidden`（Chrome 80 支持）。容器必须定高。`Enter` / `Space` 也能翻。

## 14. 测验

```html
<div class="cw-quiz" data-kit-quiz>
  <div class="cw-quiz__head">
    <span class="cw-quiz__score">得分：<b data-quiz-score>0</b> / 5</span>
    <button type="button" class="cw-btn cw-btn--ghost cw-btn--sm" data-quiz-reset>重新作答</button>
  </div>

  <section class="cw-quiz__q" data-answer="b">
    <p class="cw-quiz__stem">“第五代计算机”通常指什么？</p>
    <div class="cw-quiz__opts">
      <button type="button" class="cw-quiz__opt" data-opt="a">超大规模集成电路计算机</button>
      <button type="button" class="cw-quiz__opt" data-opt="b">以人工智能为特征的研究方向</button>
      <button type="button" class="cw-quiz__opt" data-opt="c">量子计算机</button>
    </div>
    <p class="cw-quiz__feedback" hidden>第五代是“提出方向但未形成统一器件标准”的一代。</p>
  </section>
</div>
```

行为：点选后立即判定，正确项加 `.cw-quiz__opt--ok`，错误项加 `--bad` 并把正确项标出来；解析显示；`data-quiz-score` 更新。**单选，不可改答案**（重做需点重置）。

## 15. 拖拽归类

```html
<div class="cw-dnd" data-kit-dnd>
  <div class="cw-dnd__pool">
    <div class="cw-dnd__item" draggable="true" data-answer="tech">晶体管</div>
    <div class="cw-dnd__item" draggable="true" data-answer="scale">超级计算机</div>
  </div>
  <div class="cw-dnd__zones">
    <div class="cw-dnd__zone" data-accept="tech"><span class="cw-dnd__zone-title">技术代际</span></div>
    <div class="cw-dnd__zone" data-accept="scale"><span class="cw-dnd__zone-title">机器规模</span></div>
  </div>
  <div class="cw-verdict" data-dnd-verdict hidden></div>
</div>
```

拖拽用原生 HTML5 DnD（`dragstart` / `dragover` / `drop`），移动端不保证支持——课件用于课堂电脑，可接受。放置成功后项变 `--ok` 描边。

**判断依据是 `data-answer`**（不是 `data-key`）：它与目标桶的 `data-accept` 同值才算对。**不写 `data-answer` 的项会被判为可放进任意桶**（实现里的 `!want` 短路），所以漏写属性的后果是“全对”，不会报错。

## 16. 结果条

```html
<div class="cw-verdict cw-verdict--ok">5 / 5 全对</div>
<div class="cw-verdict cw-verdict--bad">还有 2 个没归对，再试一次</div>
```

由测验/拖拽脚本写入文本与 tone 类，页面不手工管理。

## 17. 状态类命名约定

| 后缀 | 含义 |
|---|---|
| `--on` | 激活（选项卡、开关） |
| `--ok` | 正确/成功 |
| `--bad` | 错误/失败 |
| `--warn` | 需注意 |
| `--disabled` | 不可用 |
| `--alt` | 变体（对比列、次要块） |

## 18. 迁移既有页面时的例外

新页面只用上表的 `cw-` 组件。但迁移一套既有课件时，允许**保留它原来的短类名**（`.lesson` `.card` `.tree-node` `.vn-box` `.photo-card` …），理由与边界：

- 允许：类名保留，样式在 `assets/<课件>.css` 里**用令牌重写**。好处是正文 HTML 一字不改，信息架构原样保留。
- 禁止：保留原样式文件。原站三套课件合计 130+ 处写死色值，直接换变量救不回来。
- 必须：给旧变量名写**别名区**（`.lesson { --muted: var(--text-dim); --line: var(--border); … }`），接住 HTML 里残留的 `style="color:var(--muted)"`。
- 必须：删掉破坏字号阶梯的内联 `font-size`。

判断标准很简单：**换主题后页面还好看，就算过关；夜里出现深色块包深色字，就是没改干净**。

## 21. 终端面板

> §21–§25 是**仿真界面专用**组件，色值只能取 `01-tokens.md` §12.3 的 `--sim-*`。
> 全篇仅有三处允许的内联写法：`.cw-meter__bar` 的 `--v`、`.cw-topo__node` 的 `--x` / `--y`、`.cw-topo` 的 `height`（数值由 JS 或页面布局决定，没有别的传递方式）。除这三处，标签里不许出现 `style`。

**替代的旧写法**：`.server-log` `.debug-console` `.terminal` `.log-area` `.log-box` `.hex-display` `.terminal-log`（16 个网络安全课件里出现了 6 处）。

```html
<div class="cw-term" data-term>
  <div class="cw-term__bar">
    <span class="cw-term__title">SQL 调试控制台</span>
    <span class="cw-term__meta">oasis-db:3306</span>
  </div>
  <div class="cw-term__body" data-term-body>
    <div class="cw-term__line"><span class="cw-term__prompt">$</span>SELECT * FROM guests WHERE name = ''</div>
    <div class="cw-term__line cw-term__line--ok">[OK] 命中 6 行</div>
    <div class="cw-term__line cw-term__line--danger">[ERR] You have an error in your SQL syntax</div>
  </div>
</div>
```

| 类 | 作用 |
|---|---|
| `.cw-term` | 容器：`--sim-bg` 底 + 1px `--sim-line` 描边 + `--radius`，默认 `max-height: 260px`（课件 css 可覆盖） |
| `.cw-term__bar` | 标题行：`--sim-panel` 底 + 下边线，`--fs-xs`，`--sim-dim` 字 |
| `.cw-term__body` | 日志区：`overflow-y: auto`，`--font-mono`，`--fs-sm`，行高 `--lh-normal` |
| `.cw-term__line` | 单行：`--sim-fg`，`white-space: pre-wrap` + `word-break: break-all`（长报错不撑破容器） |
| `.cw-term__line--ok/--warn/--danger` | 行级状态：`--sim-ok` / `--sim-warn` / `--sim-danger` |
| `.cw-term__prompt` | 命令行提示符：`--sim-ok` + `margin-right: var(--sp-2)`（不用 flex gap） |

行为约定：

- 追加日志由课件 JS 写 `body.appendChild(div)`，**不要**用 `innerHTML =` 整体重绘（会丢滚动位置）。追加后 `body.scrollTop = body.scrollHeight`。
- 新行不做打字机动画；需要“逐行出现”时用 `setTimeout` 逐条 append，不用 CSS 动画。
- 滚动条走 `::-webkit-scrollbar`（`--sim-line` 轨道色），不用 `scrollbar-width`。

## 22. 指标卡

**替代的旧写法**：`.stat-box` `.stat-value` `.status-display` `.value-box`。

```html
<div class="cw-kpi cw-kpi--sim">
  <span class="cw-kpi__label">威胁等级</span>
  <span class="cw-kpi__value">Medium</span>
  <span class="cw-kpi__delta cw-kpi__delta--warn">↑ 2</span>
</div>
```

| 类 | 作用 |
|---|---|
| `.cw-kpi` | 浅底卡片：`--bg-card` + 1px `--border`，`--radius`，内边距 `--sp-3`，用于正文区 |
| `.cw-kpi--sim` | 深底版：`--sim-panel` 底 + `--sim-line` 描边 + `--sim-fg` 字，用于 SOC 大屏 / HMI 面板 |
| `.cw-kpi__label` | `--fs-xs` + `--text-dim`（`--sim` 下是 `--sim-dim`） |
| `.cw-kpi__value` | `--fs-xl` + `--font-mono` + `--lh-tight`（数值等宽，变值时不跳动） |
| `.cw-kpi__delta` | `--fs-xs`；`--ok / --warn / --danger` 三态 |

约定：`__delta` 的颜色表达**好坏**而非升降——“威胁等级上升”是坏，用 `--danger`；“可用性上升”是好，用 `--ok`。升降方向用 `↑ ↓` 文字表达，两者不混。

## 23. 进度条

**替代的旧写法**：`.progress-bar` `.progress-indicator` `.progress-fill`。

```html
<div class="cw-meter cw-meter--sim">
  <div class="cw-meter__head">
    <span class="cw-meter__label">锅炉压力</span>
    <span class="cw-meter__value">100.0 kPa</span>
  </div>
  <div class="cw-meter__track">
    <div class="cw-meter__bar" data-meter-bar style="--v:62%"></div>
  </div>
</div>
```

| 类 | 作用 |
|---|---|
| `.cw-meter` | 容器，上下两行 |
| `.cw-meter__head` | 标签 + 数值同行（`display: flex` + `justify-content: space-between`，**不用 gap**） |
| `.cw-meter__track` | 轨道：高 8px，`--bg-cat` 底（`--sim` 下 `--sim-line`），`--radius-sm` |
| `.cw-meter__bar` | 填充：`width: var(--v, 0%)`，`--accent-fill`；`--sim` 下 `--sim-ok` |
| `.cw-meter--warn / --danger` | 阈值态：填充换 `--warn` / `--danger`（`--sim` 下换 `--sim-warn` / `--sim-danger`） |

行为约定：进度只由 JS 改 `--v`（`bar.style.setProperty('--v', pct + '%')`），**不改 class 表达数值**；跨阈值时同时切 `.cw-meter--warn/--danger`。过渡 `transition: width var(--dur-2) var(--ease)`，`prefers-reduced-motion` 下由 kit 统一关闭。

## 24. 拓扑图

**替代的旧写法**：`.network-diagram` `.protocol-stack` `.network-topology` `.network-node` `.connection`。

```html
<div class="cw-topo" data-topo style="height:320px">
  <svg class="cw-topo__links" data-topo-links></svg>
  <div class="cw-topo__node cw-topo__node--net" data-node="internet" style="--x:24px;--y:120px">
    <i class="cw-icon" data-lucide="Globe"></i>
    <span class="cw-topo__label">互联网</span>
  </div>
  <div class="cw-topo__node cw-topo__node--compromised" data-node="db" style="--x:520px;--y:120px">
    <i class="cw-icon" data-lucide="Database"></i>
    <span class="cw-topo__label">数据库</span>
  </div>
</div>
```

| 类 | 作用 |
|---|---|
| `.cw-topo` | 容器：`position: relative`，最小高 240px；具体高度由课件 css 或内联 `height` 给（第三处登记例外） |
| `.cw-topo__links` | 覆盖全容器的 `<svg>`，`position: absolute`，`pointer-events: none`；路径由课件 JS 算 |
| `.cw-topo__node` | 节点：绝对定位 `left: var(--x); top: var(--y)`，默认 64×64（课件 css 可覆盖成 80×80），1px `--border` 描边 + `--bg-card` 底 + `--radius` |
| `.cw-topo__node--atk` | 攻击方：描边 `--sim-danger` |
| `.cw-topo__node--def` | 防守方：描边 `--sim-ok` |
| `.cw-topo__node--compromised` | 已失陷：`--danger-soft` 底 + `--danger` 描边 + 标签加粗 |
| `.cw-topo__label` | 节点下方标签，`--fs-xs`，居中，超长省略号 |
| `.cw-topo__link` | 单条连线（SVG `path`）：`stroke: var(--sim-line)`，`stroke-width: 1.5`，`fill: none` |
| `.cw-topo__link--atk` | 攻击路径：`stroke: var(--sim-danger)` + `stroke-dasharray: 6 4` |
| `.cw-topo--sim` | 深色画布变体：节点换 `--sim-panel` 底 + `--sim-line` 描边 + `--sim-fg` 字（用于终端风格的攻防拓扑，与 `.cw-kpi--sim` / `.cw-meter--sim` 同一模式） |

行为约定：

- **几何由课件的 JS 负责**，kit 只提供容器与配色。节点位置必须走 `--x/--y` 自定义属性，不要用 `left/top` 内联——否则 resize 重算时无法统一。
- 连线路径由 `getBoundingClientRect` 计算时容器必须**可见**；隐藏容器返回全 0，切章 / `display:none` 后重算会得到错线。
- 节点尺寸一旦变化，连线端点要跟着变，所以节点宽高必须在课件 css 里**集中定义一次**，不要分散写。
- 允许的动画只有“连线流动”：`stroke-dashoffset` 位移，`prefers-reduced-motion` 下停。**不用** `box-shadow` 发光表达失陷。

## 25. 拟真输入

**替代的旧写法**：`.search-box` `.fake-login` `.url-bar` `.input-group` `.prompt-input`。

```html
<div class="cw-field">
  <label class="cw-field__label" for="guestName">宾客姓名</label>
  <input class="cw-field__input" id="guestName" type="text" placeholder="输入姓名查询">
  <span class="cw-field__hint">试试带上一个单引号</span>
</div>

<div class="cw-field-row">
  <input class="cw-field__input" id="payload" type="text" placeholder="输入 payload">
  <button type="button" class="cw-btn cw-btn--primary">发送</button>
</div>

<div class="cw-field-row cw-field-row--prefix">
  <span class="cw-field__prefix">/api/download?file=</span>
  <input class="cw-field__input" id="fileParam" type="text" value="report.pdf">
  <button type="button" class="cw-btn cw-btn--primary">请求</button>
</div>
```

| 类 | 作用 |
|---|---|
| `.cw-field` | 字段组：`--sp-2` 垂直间距 |
| `.cw-field__label` | `--fs-sm` + `--text-dim` |
| `.cw-field__input` | `--bg-input` 底 + 1px `--border` + `--radius-sm` + `--fs-md` + 高 32px；`:focus` 走 `outline: 2px solid var(--accent)`（不用 `:focus-visible`） |
| `.cw-field__hint` | `--fs-xs` + `--text-faint` |
| `.cw-field-row` | `display: grid; grid-template-columns: 1fr auto`，间距用 grid `gap`（Chrome 80 可用），**不用 flex gap** |
| `.cw-field-row--prefix` | `grid-template-columns: auto 1fr auto`，用于 URL / 命令前缀 |
| `.cw-field__prefix` | `--font-mono` + `--fs-sm` + `--bg-cat` 底 + 右描边，形成“地址栏前缀”观感 |
| `.cw-field--sim` / `.cw-field-row--sim` | 深底场景：输入框换 `--sim-panel` 底 + `--sim-line` 描边 + `--sim-fg` 字 |

约定：输入框统一 32px 高，与 `.cw-btn` 对齐；**不做**内发光阴影；`placeholder` 用 `--text-faint`。

多行报文编辑器用 `.cw-field__area`（`--font-mono`、`--fs-sm`、`resize: vertical`，高度由课件 css 定），它与 `.cw-field__input` 共用同一套边框与深底变体。

## 26. 应用型全屏壳（`cw-app`）

单屏仿真课件**不套** `.cw-page`（1080px 居中），改用全屏壳（令牌依据 `01-tokens.md` §12.2）：

```html
<body class="cw cw-app">
  <header class="cw-app__bar">
    <span class="cw-app__title">业务逻辑篡改</span>
    <span class="cw-badge cw-badge--warn">仿真环境</span>
  </header>
  <div class="cw-app__body" data-cols="3">
    <section class="cw-app__col">…</section>
    <section class="cw-app__col">…</section>
    <section class="cw-app__col cw-app__scroll">…</section>
  </div>
</body>
```

| 类 | 作用 |
|---|---|
| `body.cw.cw-app` | 高 `100vh`、`overflow: hidden`、纵向 flex、内边距 `--sp-4` |
| `.cw-app__bar` | 顶部条：flex + `justify-content: space-between`、下边框 1px `--border`、下边距 `--sp-3` |
| `.cw-app__title` | 顶部标题：`--fs-lg` + `--lh-tight` + 600 |
| `.cw-app__body` | 主体：`flex: 1 1 auto` + `min-height: 0` + `display: grid` + `gap: var(--sp-3)`；列数由 `data-cols="2" / "3"` 决定 |
| `.cw-app__col` | 单列：`min-width: 0`（防止子项撑破网格） |
| `.cw-app__scroll` | 在列内滚动的块：`min-height: 0; overflow-y: auto` |

规则：

1. `cw-app` 页里**不出现** `.cw-page` / `.cw-head` / `.cw-chapter`——单屏仿真没有章节。
2. 全屏壳下纵向空间靠 `overflow-y: auto` 列分配，**不要**给 `body` 开滚动（会与 iframe 高度死结）。
3. 双栏/三栏间距用 grid `gap`（Chrome 80 支持），不用 flex gap。
4. 需要“上拓扑下日志”的页，把 `.cw-app__body` 改成单列 + 内部再嵌 `.cw-grid`，不要在同一个 grid 里混两种方向。

## 20. 图标

页面里**不用 emoji**，统一用 Lucide 图标。

```html
<i class="cw-icon" data-lucide="Ruler" data-lucide-size="16"></i>
```

渲染顺序（`courseware-kit.js` 自动执行）：

1. **宿主图标桥**：同源 iframe 里调用 `parent.HostIcons.render(document)`，走 `src/lib/icons.tsx` 的白名单，带未知名兜底。
2. **内联兜底**：直接双击打开 `file://`（拿不到 parent）时，用 kit 内置的同款 SVG。

> 新增图标要**两处都加**：`src/lib/icons.tsx` 的 `ICONS` 白名单 + `courseware-kit.js` 的 `FALLBACK_ICONS`。

当前用到的图标：

| 语义 | 图标 |
|---|---|
| 技术代际 / 设置 | `Settings` |
| 规模类型 / 度量 | `Ruler` |
| 用途形态 / 目标 | `Target` |
| 客户端 | `Laptop` |
| 服务器 | `Server` |
| 待归类模块 | `Package` |
| 操作区 / 拼装 | `Puzzle` |
| 重置 | `RefreshCw` |
| 正确 | `CircleCheck` |
| 错误 | `CircleX` |
| 流向 / 下一步 | `ArrowRight` |
| 技巧 / 提示 | `Lightbulb` |
| 参数设置 | `Sliders` |
| 字段标记 | `Tag` |

### 网络安全课件的语义映射（2026-12，16 页共用）

新页面照此表取图标，同一语义全站只用一个图标。

| 语义 | 图标 | 原 emoji |
|---|---|---|
| 酒店 / 组织 | `Building` | 🏨 |
| 手机 / 移动端 | `Smartphone` | 📱 |
| 电脑 / 终端主机 | `Laptop` | 💻 |
| 服务器 / 大屏 | `Server` | 🖥️ |
| 互联网 / 外网 | `Globe` | 🌐 |
| 网络设备 / 拓扑 | `Network` | 🖧 |
| 数据库 | `Database` | 🗄️ |
| 工控 / 生产系统 | `Factory` | 🏭 |
| 无线 | `Wifi` | 📶 |
| 传输 / 广播 | `Radio` | 📡 |
| 链路 / 关联 | `Link` | 🔗 |
| 攻击 / 对抗 | `Swords` | ⚔️ |
| 防护 / 策略 | `Shield` | 🛡️ |
| 加固完成 | `ShieldCheck` | ✅🛡 |
| 锁定 / 未授权 | `Lock` | 🔒 |
| 解锁 / 越权 | `LockKeyhole` | 🔓 |
| 密钥 / 凭据 | `Key` | 🔑 |
| 警告 / 注意 | `TriangleAlert` | ⚠️ 🟡 |
| 告警 / 应急 | `Siren` | 🚨 |
| 威胁 / 攻击者 | `Skull` | 💀 🕷 |
| 漏洞 / 恶意 | `Bug` | 🐛 |
| 目标 / 打击点 | `Target` | 🎯 |
| 循环 / 反弹 | `RefreshCw` | 🔄 |
| 设置 / 配置 | `Settings` | ⚙️ |
| 统计 / 报表 | `BarChart3` | 📊 |
| 趋势 | `TrendingUp` | 📈 |
| 日志 / 记录 | `FileText` | 📝 |
| 检索 | `Search` | 🔍 |
| 正确 / 通过 | `CircleCheck` | ✅ 🟢 |
| 错误 / 失败 | `CircleX` | ❌ 🔴 |
| 关闭 | `X` | ✖ |
| 工具 / 武器 | `Wrench` | 🔧 |
| 目录 | `Folder` | 📁 |
| 文件 | `File` | 📄 |
| 单向推进 | `ArrowRight` | ➔ → |
| 下行 / 投递 | `ArrowDown` | ⬇ |
| 消息 / 对话 | `MessageSquare` | 💬 |
| AI / 助手 | `Bot` | 🤖 |
| 提示词 / 命令行 | `Terminal` | — |
| 火 / 熔毁 | `Flame` | 🔥 |
| 爆炸 / 打击 | `Zap` | 💥 |
| 开始 / 演示 | `Play` | ▶ |
| 时间 / 延迟 | `Clock` | ⏱️ |
| Java | `Coffee` | ☕ |
| 通用资源 | `Package` | 📦 |

新增图标仍然**两处都加**：`src/lib/icons.tsx` 的 `ICONS` + `courseware-kit.js` 的 `FALLBACK_ICONS`（后者用 `bun scripts/build-icon-fallbacks.ts` 从 lucide 生成，不手写 path）。

排版符号（`→ ↓ ↑`）保留为文字，不换图标。

尺寸约定：正文内 14–16，区块标题 16–18，大区块图标 22。

### 计算机硬件 3D 实验室的原 sprite 映射（2026-12）

该页原本用 19 个自绘 `<symbol>` 图标（`<use href="#i-chip">`），已全部换成 lucide。

| 原 sprite | 图标 | 用途 |
|---|---|---|
| `i-chip` | `Cpu` | 品牌标记、部件「处理器」、载入动画 |
| `i-board` | `CircuitBoard` | 部件「主板」 |
| `i-ram` | `MemoryStick` | 部件「内存 A / B」 |
| `i-fan` | `Fan` | 部件「CPU 散热器」 |
| `i-gpu` | `CircuitBoard` | 部件「显卡」（lucide 无 Gpu，与主板共用电路板语义） |
| `i-disk` / `i-ssd` | `HardDrive` | 部件「机械硬盘」「M.2 固态硬盘」 |
| `i-power` | `Zap` | 部件「电源」 |
| `i-assemble` | `Layers` | 按钮「一键装配」 |
| `i-explode` | `Boxes` | 按钮「爆炸拆解」 |
| `i-reset` | `RefreshCw` | 按钮「重置视角」 |
| `i-focus` | `Scan` | 按钮「单独查看此部件」 |
| `i-pan` | `Move` | 工具「拖动平移」 |
| `i-rotate` | `Rotate3d` | 工具「拖动旋转」 |
| `i-plus` / `i-minus` | `Plus` / `Minus` | 工具「放大 / 缩小」 |
| `i-label` | `Tag` | 工具「显示部件名称」 |
| `i-arrow` | `ArrowRight` | 返回整体、详情页尾箭头 |

### 命令行模拟练习的 emoji 映射（2026-12）

只处理**能放图标的 DOM 位置**；终端纯文本输出里的 emoji（彩蛋行）与 ASCII art 原样保留（属于文案/图形，不是 UI 图标）。

| 原 emoji | 图标 | 位置 |
|---|---|---|
| ⌨️ | `Keyboard` | 顶栏品牌 |
| ▶ | `ChevronRight` | 目录树展开箭头（外层 `.arrow` 不动，靠 `.expanded` 旋转） |
| ▶ | `Play` | 按钮「开始第 1 关」与指引文案 |
| 📁 | `Folder` | 目录树节点 / 资源管理器 / 测验选项 |
| 📄 | `File` | 同上（文件） |
| 🗂 | `FolderTree` | 指引「缩进视图」 |
| 🗺 | `Network` | 指引「层级视图」 |
| 🏆 | `Trophy` | 剧情复习完成 |
| 🎉 | `PartyPopper` | 全通关 |
| 📖 | `BookOpen` | 按钮「进入剧情复习」 |

排版符号（`→ ↓ ↑ ↗`）保留为文字，不换图标。JS 动态插入图标后必须重跑 `CoursewareKit.renderIcons()`，否则留下空白 `<i>`。

## 19. 一致性检查

新增页面时对照本文：**组件必须来自本表**。需要新组件时，先加进本文 + kit.css，再在页面里用——不允许页面里现造一个只出现一次的样式（这正是上一版三份课件各长一副面孔的原因）。
