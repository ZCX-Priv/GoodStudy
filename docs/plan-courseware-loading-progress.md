# 计划 · 课件加载页加标题 + 真实进度百分比

> 状态：**已被 [`plan-boot-loading-and-veil-restore.md`](plan-boot-loading-and-veil-restore.md) 取代**
> 原因：对象搞错了 —— 本计划做的是**课件 iframe 遮罩**（`LoadingVeil`），而需求要的是**整个 Web 应用的首屏**加载页。已回滚，代码已不在仓库中。
> 保留原因：§9 的实测教训（`width` 过渡在加载吃紧时推不动、`0 分母顶格` 造成“冲上 80% 再卡住”）仍在适用。
>
> 原状态：已执行（后被推翻）｜日期：2026-12-08
> 前序：[`plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)（加载层骨架）、[`plan-loading-theme-fix.md`](plan-loading-theme-fix.md)（时序与 88px 图标）

---

## 1. 任务摘要

把现有的课件加载遮罩（`.veil`）升级为「有主语、有真实进度」的加载页，一次交付三件事：

| 编号 | 任务 | 目标 |
|---|---|---|
| **A** | 加一行标题 | 图标与进度条之间插入「交互式课件」，让这一层有主语，不再是一个通用的加载器 |
| **B** | 真实进度 | 摆动的不确定态退役，进度条改为 **由真实信号驱动的百分比**；字幕改为 `加载中 · 47%`（百分比并入字幕，同行） |
| **C** | 三防 | ① 加载中切主题不跳色 ② 首次绘制不先白后深 ③ 淡出时不出现「白底遮罩 → 深色内容」的接缝；同时消灭阻塞、失真、卡死 |

**布局口径**：「和每个课件的 loading 页面布局一致」= 沿用现有遮罩骨架（88px 图标 / 280px 条 / 单行字幕，间距一律用子项 `margin`），只做用户点名的两处微调，不新建第二套视觉语言。

---

## 2. 现状分析

### 2.1 现有加载页的真实结构（`src/components/LoadingVeil.tsx` + `app.css:694-871`）

| 元素 | 实测/实测值 | 当前行为 |
|---|---|---|
| `.veil` | 铺满 `.stage`，`background: var(--bg-cat)`，`pointer-events: none` | 入场动画 `veil-in` 只动位移与透明度，基态 `opacity: 1` |
| `.veil__mark` | 88×88，呼吸 2.4s | 品牌锚点，OK 不动 |
| `.veil__track` | 280×4，轨道 `--hover` | —— |
| `.veil__runner` | 30% 宽，`--accent`，`veil-slide 1.4s alternate` | **不确定态**：左右摆动，永远不到 100% |
| `.veil__words` | 280×20，三词垂直滚动 2.4s 一轮 | 等待响应中 / 加载资源中 / 页面渲染中 |

### 2.2 撤除时机（`src/components/ContentStage.tsx`）

```
activeLoading = !!activeTab && !isHome && !(loaded[id] && ready[id])
```

- `loaded`：iframe `onLoad`
- `ready`：课件 `courseware-kit.js` 在 `boot()` 末尾 `postMessage({type:'goodstudy-ready'})`
- 兜底：`onLoad` 后 1.2s（`READY_TIMEOUT_MS`）强制 `ready`
- iframe 就绪前 `opacity: 0`（`app.css:452-478`），课件自带加载动画不会提前露脸

### 2.3 已经具备的条件（决定了方案能落到什么程度）

1. **资源同源**：`src/lib/resources.ts:50` 的 `itemDir()` 固定拼 `/resources/<cat>/<item>/`，`vite.config.ts` 的 `resourcesPlugin` 同源托管 → **同源 iframe 可直接读 `contentDocument`**，这是"真实百分比"的唯一可靠来源。
2. 每个 tab 的 `src` 已在 `OpenTab` 里（`src/types.ts:52`），进度采集不需要新协议。
3. `icon.svg` 已通过 `BRAND_ICON` 暴露，图标层不动。
4. 主题令牌双值齐全（`src/styles/tokens.css:3` / `:64`），遮罩本来就只用令牌 —— 问题是**没有过渡**。

### 2.4 三个必须先说清的现状缺陷（不修就会顶掉这次的需求）

**缺陷 1 — `onLoad` 永不到达时遮罩永挂（真实"进度卡死"）**

兜底定时器写在 `onLoad` 回调里（`ContentStage.tsx:186-193`）。若 iframe 连 `load` 都不触发（网络挂起、`src` 指向不存在的路径、服务端 404 循环），`loaded` 永为 `false`，**遮罩永久停留**，用户只能关标签。这一条与"不要出现进度卡死"直接冲突，必须一并修。

**缺陷 2 — `.veil` 没有 `background-color` 过渡**

`html.is-theme-snap .layout *` 在圆形揭示期间会 `transition: none !important`（`app.css:884-888`），这是**期望行为**（圆内外必须是终态色）。但揭示之外的路径（`prefers-reduced-motion` 直接 apply、将来任何非揭示式主题变更）会让遮罩**整块硬跳**。这就是"由白突然变黑"最可能的观感来源之一。

**缺陷 3 — 遮罩底色与课件底色无人对账**

遮罩用 `--bg-cat`（浅色 `#fbfaf7` / 暗色 `#24272d`），iframe 用 `--bg-main`（`#ffffff` / `#181a1e`），而第三方课件（CyberChef）与部分自带深色块的课件**自带底色**。淡出那 180ms 里，两层底色若不同源，观感就是"白底遮罩淡出 → 深色内容浮现"，即缺陷反馈里的第三种"由白突然变黑"。

---

## 3. 涉及文件

| 路径 | 动作 |
|---|---|
| `src/lib/loadProgress.ts` | **新增**：进度聚合器（权重表 + 单调钳制 + 子资源真实计数），纯函数为主 |
| `src/components/LoadingVeil.tsx` | 改：新增 `label` 标题行、`percent` 真实进度、字幕改 `加载中 · N%` |
| `src/components/ContentStage.tsx` | 改：每 tab 一个 meter；挂载即总超时；同源采样；`ready` → 100%；把 percent 传给遮罩 |
| `src/styles/app.css` | 改：`.veil__label` / `.veil__fill` / `.veil__pct` 新增；`.veil__runner` 摆动退役；`.veil` 加底色过渡；`prefers-reduced-motion` 段同步 |
| `docs/02-layout.md` | 改：§1.3 新增「宿主加载页」小节（规范要求“改组件先改文档”；宿主壳层归 02，`cw-` 课件组件才归 03） |
| `docs/plan-courseware-loading-progress.md` | 本文件 |

不动：`resources/**`（课件内容零改动）、`src/lib/themeSweep.ts`（揭示机制正确，只是给遮罩补过渡）。

---

## 4. 分步执行方案

### A · 标题行（图标与进度条之间）

结构（`LoadingVeil.tsx`）：

```html
<div class="veil veil--on" role="status">
  <span class="veil__mark"><img class="veil__logo" src="icon.svg" alt=""></span>
  <span class="veil__label">交互式课件</span>
  <span class="veil__track"><span class="veil__fill"></span></span>
  <span class="veil__words">加载中 · <span class="veil__pct">47%</span></span>
</div>
```

尺寸与间距（Chrome 80 没有 flex `gap`，全部用子项 `margin`）：

| 项 | 值 | 依据 |
|---|---|---|
| `.veil__mark` | 88×88，`margin-bottom: 14px` | 原 24px 拆成「图标下 14 + 标题下 18」，保持视觉密度 |
| `.veil__label` | `--fs-lg`(16px) / 600 / `--text` / `letter-spacing: .02em` / `margin-bottom: 18px` | 介于 88px 图标与 280px 条之间，比 13px 字幕高一级，形成 图标→标题→条→字幕 的四级层次 |
| `.veil__track` | 280×4 不变，填充 `--accent` | **不动尺寸**：用户只说"微调"，加高进度条属于未被要求的设计变更 |
| `.veil__words` | 不变（280 / 20px / 13px / `--text-dim`） | —— |

*为什么标题不写在图标上面*：图标是品牌锚点，标题是"这是什么"，视觉顺序应为 品牌 → 名称 → 进度 → 状态，与 `docs/01-tokens.md` 的层级习惯一致。

### B · 真实进度（核心）

**B0 先划清能力边界（诚实说明）**

浏览器**没有任何 API** 能给出"这个文档还需要下载多少字节"。`PerformanceResourceTiming` 只有完成后的 `transferSize`；`fetch` 预取会与 iframe 争抢/重复下载（对 58 MB 的 CyberChef 是实打实的浪费），并且把加载串行化 —— 那就是用户说的"阻塞"。所以：

> **进度 = 真实里程碑 + 真实子资源完成比的加权**，没有任何定时器编造的数字；数字单调不减、整数化、**只有课件真的 ready 才到 100%**。

**B1 权重表（`src/lib/loadProgress.ts`）**

| 阶段 | 真实信号 | 权重 |
|---|---|---|
| `requested` | iframe 挂载 | 6 |
| `commit` | `contentDocument.URL` 已不是 `about:blank`（导航已提交） | 14 |
| `interactive` | `contentDocument.readyState === 'interactive'`（DOM 解析完） | 30 |
| `resRatio` | 子资源完成比：`img`（`complete`）+ `link[rel~=stylesheet]`（`sheet` 非空）+ `video/audio`（`readyState >= 1`） | 30 → 80 |
| `load` | iframe `onLoad` | 86 |
| `ready` | `goodstudy-ready` 消息 | 100 |
| `forced` | 兜底超时 | 100（并立即撤遮罩） |

**分母只在 `interactive` 之后统计**——这是关键技巧：此刻 DOM 解析完毕，资源元素集合已稳定，比例不会因分母增长而回退；`interactive` 之前用里程碑顶住，不猜。

```ts
export function computePercent(s: LoadState): number {
  if (s.ready) return 100;
  if (s.loaded) return 86;
  if (!s.interactive) return s.committed ? 14 : (s.requested ? 6 : 0);
  const p = s.resTotal > 0 ? s.resDone / s.resTotal : 1;   // 无待完成子资源 → 直接顶格
  return 30 + Math.round(p * 50);                          // 30 → 80
}
```

**B2 采样器（`ContentStage.tsx`）**

- 每个「已挂载且未 ready」的 tab 一个 `setInterval`：活动标签 120ms，非活动 300ms；`loaded && ready` 或组件卸载/LRU 淘汰时立刻 `clearInterval`。
- 每轮只做三件廉价事：读 `readyState` → 缓存一次 `resTotal` → 统计 `resDone`（遍历缓存的元素数组，不重复 `querySelectorAll`）。
- **全部访问都包在 `try/catch`**：跨域课件（`item.url` 指向外部）读 `contentDocument` 会抛 —— 此时 `crossOrigin = true`，采样停表，退化为纯里程碑进度（6 → 14 → 86 → 100），**不报错、不阻塞、不假装**。
- 显示层：`shown = Math.max(shown, compute(s))`，只在不同才 `setState`（最多 10 次/秒），避免每 120ms 触发一次 React 重渲染。

**B3 三条抗毛病线**

| 毛病 | 对策 |
|---|---|
| **阻塞** | 采样是旁路观察，绝不在 iframe 挂载前做任何预取；不做字节级预下载；所有 DOM 访问 `try/catch` 且不参与渲染关键路径 |
| **失真** | 数字只报真实值：单调不减（`Math.max` 钳制）、整数、`ready` 之前永不为 100；条宽用 `transition: width 200ms linear` 平滑到"已经达到的真实值"，不是编造中间值 |
| **卡死** | ① 兜底从"`onLoad` 后 1.2s"前移为"**挂载即启动**总超时"（`src` 为远程/大文件时 20s，本地页面 12s），到点强制 `ready` → 遮罩必定撤除；② 子资源比例长时间不动时不编造数字，改用**填充段上极缓慢的高光流动**（`transform` 驱动，走合成层）表达"还活着" |

### C · 三防（由白突然变黑）

**C1 切主题不跳色** —— 给 `.veil` 与其内部件补颜色过渡：

```css
.veil {
  background-color: var(--bg-cat, var(--bg-main));
  transition: background-color var(--dur-2) var(--ease);
}
.veil__track { transition: background-color var(--dur-2) var(--ease); }
.veil__fill  { transition: width 200ms linear, background-color var(--dur-2) var(--ease); }
```

*注意*：`html.is-theme-snap .layout *` 会在圆形揭示期 `!important` 掐掉它 —— 这是**要保留**的行为（圆内外必须是终态色，过渡交给 clip-path）。本条的收益在揭示之外的路径（`prefers-reduced-motion`、将来任何直接 apply）与"揭示结束后立刻切主题"的边界。

**C2 首次绘制不先白后深**

- 生产构建的 CSS 由 Vite 输出为 `<head>` 里的**阻塞式 `<link>`**，第一帧就是终态色；本轮改动的验收会实测一次 dist 产物确认（若被拆成异步加载则回退为内联关键 CSS）。
- 新增元素**禁止出现任何非令牌色**：不写 inline `background:#fff`，不写回退字面色值，`--bg-cat` 缺失时回退到 `--bg-main`（仍是令牌）。
- 暗色下填充与轨道都要重算对比：`--accent`(`#7fb0e8`) on `--hover`(`#2c2f36`) 达标，无需新令牌。

**C3 淡出接缝**

`ready` 到达、开始淡出前，同源读一次课件的实际底色，把遮罩底色在 180ms 内缓变过去，再淡出：

```ts
function contentBg(frame: HTMLIFrameElement): string | null {
  try {
    const d = frame.contentDocument;
    if (!d || !d.body) return null;
    let c = getComputedStyle(d.body).backgroundColor;
    if (!c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)') {
      c = getComputedStyle(d.documentElement).backgroundColor;
    }
    return c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)' ? c : null;
  } catch (e) { return null; }   /* 跨域：保持令牌色 */
}
```

量到的色与当前遮罩色相同 → 不动作（no-op）。跨域读不到 → 不动作。这样"白底遮罩"与"深色课件"之间不再有硬边，而是 180ms 的底色交接。

### D · 文案

| 位置 | 文案 |
|---|---|
| 标题行 | `交互式课件` |
| 字幕行 | `加载中 · N%`（N 为 0–100 的真实整数；`·` 前后各一个半角空格） |
| 无障碍 | 遮罩 `role="status"` + `aria-label="正在加载课件"`；百分比节点 `aria-hidden="true"`，避免每 1% 触发一次读屏播报 |

---

## 5. 验收方式

| # | 检查 | 方法 | 通过判据 |
|---|---|---|---|
| 1 | 类型与构建 | `npm run typecheck` + `npm run build` | 0 error |
| 2 | 数字单调且真实 | 每 40ms 采样 `.veil__pct` 文本，记录序列 | 序列非递减、全部为整数且 ∈[0,100]、**`ready` 前不出现 100**、结束时确实 100 |
| 3 | 不卡死（三条路径） | ① 正常小课件；② CyberChef（不引 kit）；③ 临时把 tab 的 `src` 指向不存在的路径 | 三条路径都能在 ≤ 各自超时内撤除遮罩，无"永久停留" |
| 4 | 不阻塞 | 记录从点击到 iframe `onLoad` 的时间，对比改动前后 | 差值在噪声范围内（±30ms），不得出现"等进度条才开始下载" |
| 5 | 主题三防 | 夜间模式：① 首次打开课件 ② 加载中切昼夜 ③ 打开自带深色底的课件 | 逐帧截图无白色帧；`.veil` 相邻两帧 `background-color` 色差连续，无阶跃 |
| 6 | 布局不抖 | 字幕从 `9% → 10% → 100%` 时量 `加载中 ·` 的 `getBoundingClientRect().left` | 位置不变（`.veil__pct` 定宽右对齐） |
| 7 | 比例关系 | 量 `.veil__mark` / `.veil__label` / `.veil__track` 宽度 | 88 / 80 / 280，三者水平居中对齐 |
| 8 | Chrome 80 | 对改动文件扫禁项：`gap:`、`inset:`、`:is(`、`aspect-ratio`、`backdrop-filter`、`??=`、`\|\|=`、`.at(` | 0 命中 |

不做：不逐课件截图、不给动画写单测、不做并发压测。

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| A1 | 「和每个课件的 loading 页面布局一致」= 沿用现有 `.veil` 骨架，不新建第二套视觉 | 现有遮罩就是"每个课件加载时看到的那一层"，`plan-loading-veil-and-tabbar.md` 已定过骨架 |
| A2 | 字幕 = `加载中 · 47%`，百分比并入字幕行，不另设独立数字位 | 用户本轮明确选择（问题 1 / 问题 2） |
| A3 | 百分比 = 真实里程碑 + 真实子资源完成比加权 | 浏览器无"总字节"API；预取会阻塞并重复下载 58 MB；该方案每个数字都能追溯到真实信号 |
| A4 | 进度条 280×4 尺寸不变，只把摆动换成真实填充 | 用户要求"微调"，加高属于未授权设计变更 |
| A5 | 抗卡死用「填充段高光流动」而不是「缓慢蠕动数字」 | 蠕动数字 = 编造进度，与"不要进度失真"直接冲突；liveness 交给 CSS 动画 |
| A6 | 兜底超时从 `onLoad` 后 1.2s 前移到「挂载即启动」 | 修掉 §2.4 缺陷 1：`load` 不来时遮罩永久停留 |
| A7 | 跨域课件退化为里程碑进度而非报错 | 目前 `item.url` 无跨域项，但 `src/types.ts` 保留了该能力，不得因加进度而破坏 |

---

## 7. 风险点与注意事项

| 风险 | 影响 | 应对 |
|---|---|---|
| 同源假设 | 若日后有 `item.url` 指向外部站点，读不到 `contentDocument` | `try/catch` + `crossOrigin` 降级，功能不退化（A7） |
| CyberChef 体量大（58 MB、DOM 重） | 采样遍历成本 | 分母只 `querySelectorAll` 一次并缓存；`done` 端只遍历缓存数组；`loaded && ready` 即停表 |
| React 重渲染频率 | 10 次/秒的 setState 会挤占主线程 | 仅整数变化才 setState；进度状态提到 `ContentStage` 内部，不向 `App` 冒泡 |
| `prefers-reduced-motion` | 全场过渡被压到 0.01ms，条宽会瞬跳 | 可接受：系统级偏好下整站都是瞬切；`fill` 的宽高变化不依赖动画正确性 |
| 主题揭示期过渡被掐 | C1 的过渡在揭示期失效 | 期望行为：圆内外保持终态色，由 `clip-path` 承担过渡（`app.css:879-888` 注释） |
| 令牌封闭 | 新增样式若写死色值即违规 | 全部走 `--bg-cat/--hover/--accent/--text-dim`，无新增令牌 |
| Chrome 80 | 禁用现代特性 | 不用 `gap`、`inset`、`:is()`、`aspect-ratio`、逻辑赋值、`.at()`；`transition` 只作用于 `width` / `background-color` |

---

## 8. 参考资料

- 骨架与动效来源：[`docs/plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)
- 时序与 88px 图标依据：[`docs/plan-loading-theme-fix.md`](plan-loading-theme-fix.md)
- 令牌表：[`docs/01-tokens.md`](01-tokens.md)
- Chrome 80 禁用清单：[`docs/05-chrome60.md`](05-chrome60.md)
- 组件规范（宿主壳层归 02，已登记）：[`docs/02-layout.md`](02-layout.md) §1.3
- 实现位置：`src/components/LoadingVeil.tsx`、`src/components/ContentStage.tsx`、`src/lib/loadProgress.ts`、`src/styles/app.css` 的 `.veil*`

---

## 9. 执行期修订（实测驱动，已在代码与 02 文档中同步）

实施阶段跑了真实构建 + 浏览器采样，推翻了计划里的两处写法：

| # | 计划写法 | 实测结果 | 改为 |
|---|---|---|---|
| R1 | 填充条用 `width` + `transition: width 200ms` | 主线程被 iframe 解析占满时，width 过渡推不动，**数字已 100%、条还是 0 宽**（复现两次） | 改 `transform: scaleX()`（合成层，不依赖主线程、不重排）；过渡**直接取消** —— 加了 transform 过渡后同样会停在起点，只有“值一到就画”才能保证条与数字永远同步 |
| R2 | 总兜底（15s）只置 `ready` | 撤除条件是 `loaded && ready`，而总兜底恰恰是 `load` 永不触发的情形，只置 ready 遮罩仍下不来 —— 等于没修 | `finish(tabId, forced)`：兜底路径（load 后 1.2s、挂载起 15s）同时结束 `loaded` 的等待；课件主动上报 ready 的路径**不**置 loaded，避免同步子资源未下完就露脸 |
| R3 | — | 加载最吃力的几百毫秒里，呼吸与高光都被主线程拖住，而那一刻正是用户盯着遮罩看的时候 | `.veil__mark` 与 `.veil__fill` 加 `will-change: transform`，让这两个小元素走合成层（仅遮罩挂载期间存在） |

实测记录（`http://127.0.0.1:4173`，Chrome 145，dist 产物）：

- 进度序列：`0% → 6% → 100%`（快页面），`6% → 100%`（CyberChef，无 kit，走 load 后 1.2s 兜底）；`scaleX` 与百分比数字逐一对应
- 夜间模式：遮罩从**第一帧**起就是 `rgb(36,39,45)`（`--bg-cat` 夜间值），无白色帧；`transition-property` = `background-color`
- 揭示期：`is-theme-snap` 生效时遮罩 `transition: none`，与全站同步切换（由 `clip-path` 承担过渡）
- 未端到端验证：「`load` 永不触发」需要一台挂起的服务器，本轮只验证了 `forced` 分支本身（CyberChef 路径覆盖）
