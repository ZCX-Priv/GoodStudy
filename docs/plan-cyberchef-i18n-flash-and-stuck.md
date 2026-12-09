# 计划 · CyberChef 执行按钮英文闪回 + 添加操作后输入区卡死

> 状态：待批准执行
> 上游：`docs/plan-cyberchef-full-i18n.md`、`docs/plan-cyberchef-i18n-popover.md`
> 反馈：① 自动执行/点执行时短暂出现 "Bake"/"Cancel"；② 双击或拖拽添加操作后，输入输出区百分百卡住，需再点 1~n 次才能输入

## 一、任务摘要

两个症状都出在 i18n 层，但不是一回事：

- **问题 1 是"翻译晚了一帧"**：CyberChef 把按钮文字改写成英文，i18n 观察器固定延迟 60 ms 才翻译，中间露出 74 ms 的英文。
- **问题 2 是"悬浮简介浮层残留"**：拖拽时浏览器不派发 `mouseleave`，bootstrap popover 就此常驻在页面上（`opacity:1`、`pointer-events:auto`、`z-index:1060`），正好盖住配方区与输入区左侧，点击全被它吃掉。跟 DOM 遍历开销无关（实测全量翻译只有 5 ms 量级）。

目标：执行按钮在三种状态（`Bake!` / `Cancel` / `Loading...`）下**一帧都不露英文**，且点击语义不变；添加操作后**浮层立即消失**，输入输出区随时可点击。

## 二、现状分析（均为本轮实测）

### 2.1 问题 1：74 ms 的英文窗口

`i18n.js` 的观察器是 `setTimeout(…, 60)` 合帧（`i18n.js:310` 起），且只监听 `childList`。CyberChef 的 `toggleBakeButtonFunction` 是这样改按钮的：

```js
var t = document.getElementById("bake"), r = t.querySelector("span");
case "cancel":  r.innerText = "Cancel";   …
case "loading": r.innerText = "Loading..."; …
```

实测一次点击执行，`#bake` 内的文本时序（`MutationObserver` + `performance.now()` 记录）：

| 时刻(ms) | 文本 | 说明 |
|---|---|---|
| 235975 | `CANCEL` | CyberChef 写入，"Cancel" 分支 |
| 236004 | `BAKE!` | 烘焙完成写回 |
| 236078 | `执行！` | i18n 迟到 74 ms 才翻 |
| 236244 | `BAKE!` | 又一次状态切换 |
| 236317 | `执行！` | 再迟到 73 ms |

结论：**每次状态切换都露出 ~74 ms 英文**。用户看到的正是这个窗口。

### 2.2 问题 2：popover 残留（不是性能问题）

先排除了"翻译太慢拖垮主线程"这个假设——实测一次全量翻译的成本：

| 项 | 实测 |
|---|---|
| `document.body` 文本节点数 | 1544 |
| 全量文本遍历耗时 | 1.3 ms |
| 552 个操作名读 `textContent` | 2.1 ms |
| 120 次 `getComputedStyle` | 2.1 ms |

合计 5 ms 量级，不可能造成"点几次才有反应"。

真正的元凶是操作条目的悬浮简介（`data-toggle="popover"`，`data-placement="right"`，`data-trigger="hover"`，276×239 px，`z-index:1060`）：

| 场景 | 实测结果 |
|---|---|
| 悬停操作 | `.popover` 出现，`opacity:1`、`pointer-events:auto`，浮层中心命中 `popover-body` |
| 移开鼠标后 0 ms / 120 ms | 浮层仍在且 `opacity:1`，**中心点命中的依旧是 `popover-body`** |
| 移开鼠标后 350 ms | 已移除（淡出结束） |
| **拖拽结束 800 ms 后** | **浮层依然存在且可见**（`popAfterDrag:1`、`visible:1`，中心命中 `popover-body`） |

拖拽时浏览器用 drag 组合事件替代了鼠标事件，`mouseleave` 不会派发，bootstrap 的 hover 触发器因此收不到"该隐藏"的信号 —— **popover 常驻，永久拦截点击**，这与用户说的"拖上去百分百卡住"完全吻合。双击场景同理，只是它会在 350 ms 后自行消失，用户需要多点几次才能赶上。

浮层位置由 `data-placement="right"` 决定，贴在操作条目右侧，覆盖范围正好压到配方面板与输入区左半部分。补充测试：清空配方后输入区三点（左/中/右）命中都是 `cm-content`，说明遮挡来自浮层而不是 `#input-text` 自身；`.modal-backdrop` 实测 0 个。

### 2.3 一个被推翻的旧假设

上一轮计划里写过"观察器缺 `characterData` 导致动态文案译不到"。本轮实测表明：`innerText =` 会重建文本节点，属于 `childList` 变更，所以**文案确实被译到了，只是晚 74 ms**。`characterData` 仍是应该补的（更省事、更及时），但它不是这两条症状的根因。

## 三、涉及文件 / 模块

- `resources/03-cryptography/CyberChef/i18n/i18n.js` —— 新增 bake 按钮同步观察器（微任务内翻译，不延迟）；新增拖拽期浮层清理；观察器补 `characterData`
- `resources/03-cryptography/CyberChef/i18n/i18n.css` —— 浮层淡出期间不拦点击；bake 按钮译文用伪元素时的字号变量
- `docs/10-cryptography.md` —— §1.2.2 记录这两条坑（拖拽不派发 mouseleave、按钮文案必须走伪元素）
- 不动 `assets/`、`modules/`、`index.html`

## 四、分步执行方案

### 步骤 1 · 执行按钮改走伪元素 + 同步翻译（根治闪回）

1. `#bake` 内的 `<span>` 与 `#step` 按钮统一交给 `::before` 显示译文：JS 只写 `data-gs-zh` 与一个 class，**`textContent` 永远保持英文**。
   - 好处一：CyberChef 的 `bakeClick` 读的是按钮 `textContent`，保持英文后官方分支重新生效，`bindBakeFallback` 从"必需"降级为"保险"（保留不动）。
   - 好处二：即使译文晚到，用户看到的也只是上一帧的中文或短暂空白，不会出现英文。
2. 给 `#bake` 挂**专属 `MutationObserver`**（`childList + characterData + subtree`），回调里**同步**更新 `data-gs-zh`（不再走 60 ms 合帧）。MutationObserver 回调在微任务里执行，早于下一次绘制，因此不会有中间帧。
3. 覆盖三种状态：`Bake!` / `Cancel` / `Loading...`（后两者当前词典里没有，需补 `Cancel`、`Loading...`）。
4. 顺带把 `Auto Bake` 标签、`#auto-bake-label` 一并纳入同一机制（同类风险）。

### 步骤 2 · 拖拽与双击后清理浮层（根治卡死）

1. 在 `document` 上以捕获阶段监听 `dragstart` / `dragend` / `drop`：
   - `dragstart`：把当前所有 `.popover`、`.tooltip` 收起（优先 `jQuery(el).popover('hide')` / `.tooltip('hide')`，jQuery 不可用时回退移除 DOM 节点）；
   - `dragend` / `drop`：再收一次（覆盖"拖到一半取消"）。
2. `dblclick` 后同样收一次浮层（覆盖"双击后鼠标还停在条目上"的 350 ms 窗口）。
3. CSS 兜底：淡出过程中的浮层不拦点击
   ```css
   .popover:not(.show), .tooltip:not(.show) { pointer-events: none; }
   ```
   只在 `pointer-events` 层解决，不影响浮层内链接的可点性（`.show` 状态下照旧）。
4. 排查其余浮层：`.dropdown-menu`、`#output-loader`、`#magic` 是否也会在添加操作后遮挡输入输出区（本轮只测了 popover/tooltip/backdrop，其余在执行时逐个确认）。

### 步骤 3 · 观察器补 `characterData`

`observer.observe(document.body, { childList: true, subtree: true, characterData: true })`，配合现有的 `applying` 标志与"值相同就不写"判断防回环。目的：像 `#output-loader .loading-msg` 这类直接改文本节点的写入也能被及时译到。

### 步骤 4 · 验证（单次页面抽查，不跑 headless 脚本）

一次 `browser evaluate` 完成：

1. 记录 `#bake` 文本序列 → **断言：序列里不出现 `Bake`/`Cancel`/`Loading` 的可见帧**（英文 textContent 允许存在，因为已被 `font-size:0` 隐藏，检查伪元素显示值与 `data-gs-zh`）。
2. 模拟 hover → `dragstart` → `drop` → `dragend` → 等 500 ms → **断言：`.popover` 数量为 0**，且浮层原位置 `elementFromPoint` 命中输入区/配方区而不是 `popover-body`。
3. 双击添加操作 → 立即在输入区点击 → **断言：`document.activeElement` 落在 `cm-content`，且能接收输入**（写入一次 `app.setInput` 后读回）。
4. 手工确认一次：拖一个操作上去，直接点输入框打字。

不做：不重复跑全量 506 操作遍历、不做多轮重复截图。

## 五、验收方式

| 项 | 判据 |
|---|---|
| 执行按钮无英文闪回 | 点击执行 / 自动执行各一次，按钮文字始终是中文（`执行！` ↔ `取消` ↔ `加载中…`），无英文帧 |
| 按钮语义不变 | 烘焙中点击可取消；烘焙结束后点击可再次执行（官方分支 + 兜底双保险） |
| 拖拽后不卡 | 拖任意操作到配方区，随后直接点输入区即可输入，无需重复点击 |
| 双击后不卡 | 双击添加操作后立即点输入区即可输入 |
| 浮层不残留 | 拖拽/双击结束 500 ms 后页面内 `.popover` 数量为 0 |
| 悬浮简介仍可用 | hover 操作仍有中文简介弹出，链接可点 |
| Chrome 80 | 新代码仍为 ES5；`pointer-events` 与 `MutationObserver` 均为 Chrome 80 支持的特性 |

## 六、假设与决策

1. **按钮文案改走伪元素**：这是把"翻译晚一帧"变成"永远不会看到英文"的唯一干净解法，同时让 `bakeClick` 的官方分支重新可用。代价是这枚按钮的字号要用 CSS 变量接一下（现有 `.gs-op-zh` 规则已经这么干）。
2. **浮层清理走事件驱动**，不用定时器轮询：`dragstart/dragend/drop/dblclick` 四个时机足够覆盖，性能开销可忽略。
3. **保留 `bindBakeFallback`**：虽然官方分支恢复后它不再必需，但它是"中文按钮 + 官方逻辑空转"场景的保险，删除反而增加回归风险。
4. **不引入 jQuery 硬依赖**：优先用 `window.jQuery`，缺失时回退直接移除浮层节点。
5. **不做性能优化**：实测 5 ms 量级，当前的合帧策略没有性能问题，不动它。

## 七、风险点与注意事项

| 风险 | 说明 | 应对 |
|---|---|---|
| 伪元素方案影响按钮尺寸 | `font-size:0` + `::before` 若字号变量取错，按钮会变矮/变宽 | 用 `--gs-op-size` 继承按钮自身 `font-size`；抽查按钮高度与改造前一致 |
| 浮层被强杀后 bootstrap 状态不同步 | 直接移除 DOM 会让插件内部引用悬空，下次 hover 可能报错 | 优先 `popover('hide')`；回退删除时同时清掉条目上的 `aria-describedby` |
| 清理浮层误伤正在阅读的简介 | `dragstart` 时用户可能正看着简介 | 只在拖拽/双击这两个明确时机清理，hover 不清理 |
| 观察器自触发回环 | 同步翻译会再次触发 observer | 用 `applying` 标志 + 值相同不写；必要时在回调里先 `takeRecords()` 清空 |
| 与上一轮改动叠加 | `translateOps` 现在同时处理侧栏与 `.op-title` | 改动前先跑一次现有回归（双击删除、执行、语言往返），确认基线未破 |

## 八、参考资料

- 上游计划：`docs/plan-cyberchef-full-i18n.md`（§6.6 文案即逻辑清单）、`docs/plan-cyberchef-i18n-popover.md`
- 项目规范：`docs/10-cryptography.md` §1.2（双语层边界）、§1.2.1（全量词表与属性类翻译范围）
- 实测依据：本轮 `browser evaluate` 的 `bakeSeq` 时序、`afterLeave` / `drag` / `inputProbes` 三组数据（见 §2.1、§2.2 表格）
