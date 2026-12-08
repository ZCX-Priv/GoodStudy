# 计划 · 加载时序修复 + 加载层比例 + 昼夜切换重做

> 状态：待确认（规划模式产出，除本文件外未改动任何文件）
> 日期：2026-12-07
> 上一轮：[`docs/plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)（本计划是它的修正）

---

## 1. 任务摘要

用户三条反馈，逐条对应一个根因：

| # | 用户原话 | 实际根因 | 修法 |
|---|---|---|---|
| **1** | 「要么白屏一下才出来，然后闪一下又消失；要么先出现课件自带的加载动画，再变成这个加载动画」 | ① 遮罩有 120ms 延迟启动；② **激活的 iframe 一挂载就 `visibility: visible`**，与 ready 无关 | 遮罩立即显示 + **iframe 在 ready 前 `opacity: 0`** + 交叉淡化 |
| **2** | 「icon.svg 太小，视觉上和巨大的进度条相比非常 mini，应该变大，正方形边长至少大于字幕长度」 | 图标 56px、字幕「等待响应中」实测 65px → 图标比字幕还小 | 图标 56 → **88px** |
| **3** | 「昼夜切换和 MOSS 的丝滑比起来连垃圾都不像」 | **`apply()` 在覆层动画之前**：内容先瞬间变色，然后一个**与背景同色的纯色圆盘**放大淡出 → 观感是「内容闪一下变色，再被纯色吞掉又吐出来」 | 重做为 **clip-path 圆形揭示**（新内容从按钮圆心真正扩开） |

---

## 2. 现状分析（代码级根因）

### 2.1 加载时序：三个独立缺陷叠在一起

**缺陷 A — 遮罩延迟 120ms 才挂载**

`src/components/LoadingVeil.tsx`：

```ts
const SHOW_DELAY_MS = 120;   // 点开课件后 0–120ms 什么都没有
const FADE_MS = 200;
```

点击 → 120ms 空白 → 遮罩淡入 200ms。这 120ms 就是「白屏一下」。

**缺陷 B — iframe 在 ready 之前就已经可见**（这是「先出现 CyberChef 自己的动画」的直接原因）

`src/styles/app.css`：

```css
.stage__frame { visibility: hidden; }
.stage__frame--active { visibility: visible; }   /* 只要被激活就立刻可见，与 ready 无关 */
```

`src/components/ContentStage.tsx` 的渲染逻辑里，iframe 挂载即带 `--active`。所以：

```
点击 → iframe 挂载并立即可见 → 它自己的 loading 动画（CyberChef 那三条彩色弧）先画出来
     → 120ms 后宿主遮罩才盖上来 → 用户看到「课件的动画 → 宿主动画」切换
```

**缺陷 C — 遮罩撤销时内容早已完整呈现**

ready 到达时才撤遮罩，而此时 iframe 已经画好了几百毫秒。遮罩 200ms 淡出，观感是「遮罩闪一下消失，内容一直在那儿」。

### 2.2 图标与字幕的比例

| 元素 | 实测 |
|---|---|
| `.veil__mark` | **56×56** |
| `.veil__words` 单行 | 20px 高，最长词「等待响应中」= 5 字 × 13px ≈ **65px** |
| `.veil__track` | 280×4 |

图标（56）比字幕（65）还窄，而且只有进度条长度的 1/5 —— 这就是「mini」的来源。

### 2.3 昼夜切换：为什么看着假

`src/lib/themeSweep.ts` 的实际执行顺序：

```ts
document.body.appendChild(disc);   // 圆盘：background-color: var(--bg-main)
apply();                           // ← 先切主题：整页瞬间变成新配色
void disc.offsetWidth;
disc.className = 'sweep sweep--run';   // 圆盘 scale(0.001) → 1，同时 opacity → 0
```

问题有两层：

1. **顺序反了**。切主题发生在动画之前，所以「变色」是一次瞬时的、全屏的、无过渡的跳变。动画只是在变色之后补一个纯色圆盘，纯装饰。
2. **圆盘是纯色**（新主题 `--bg-main`），它放大时盖住的是同一底色上的内容 —— 观感不是「新内容扩开」，而是「内容先变色，再被一块同色圆盘吞掉又吐出来」。这和 MOSS 那种「新画面从按钮处涌出」是两件完全不同的事。

**Chrome 80 的硬边界（必须先说清）**：

| 方案 | 可行性 |
|---|---|
| View Transitions API（真·内容级圆形揭示） | ❌ Chrome 111+ |
| html2canvas 抓快照再揭示 | ❌ 舞台 70% 面积是 iframe，canvas 抓不到跨文档内容 |
| 复制一份 DOM 叠层做新旧两层 | ❌ 丢状态、卡顿、树有 500 节点 |
| **clip-path 圆形揭示**（冻结旧底色 + 新内容扩开） | ✅ Chrome 55+ 支持 `circle()` 插值 |

所以能做的上限就是 clip-path 揭示 —— 预览里已经做了可点的对照（方向 A / B / C）。

---

## 3. 涉及文件

| 路径 | 动作 |
|---|---|
| `src/components/LoadingVeil.tsx` | 去掉 120ms 延迟，改为立即挂载；加最短停留 320ms；淡出与 iframe 淡入对齐 |
| `src/components/ContentStage.tsx` | 给 iframe 打 `--ready` 类（**只有 ready 的才 `opacity: 1`**）；透传 ready 状态 |
| `src/styles/app.css` | `.stage__frame` 加 `opacity: 0` + `--ready` 规则；`.veil__mark` 56 → 88 |
| `src/lib/themeSweep.ts` | 重写为 clip-path 揭示（或按选定方向改） |
| `src/hooks/useTheme.ts` | 调用处签名不变，内部交接口不变 |
| `docs/01-tokens.md` §9 | 若新增时长令牌（`--dur-5`）需登记 |

---

## 4. 分步执行方案

### A · 加载时序（三个缺陷一起修）

**A1 遮罩立即出现，不再延迟**

```ts
/* 去掉 SHOW_DELAY_MS 的“防闪”延迟——它制造了 120ms 白屏。
   防闪改由“最短停留”承担。 */
const MIN_VISIBLE_MS = 320;
const FADE_MS = 200;
```

- `visible` 变真 → **同一帧**挂载（`useEffect` 里直接 `setMounted(true)`，不带 timeout）
- 记录挂载时刻；`visible` 变假时若已显示不足 320ms，则等到 320ms 再开始淡出
- 淡出 200ms 后卸载

*为什么*：延迟是为了「加载太快时别闪一下」，但代价是每次加载都先白屏 120ms。正确做法是**立即显示 + 保证最短停留**——快的时候遮罩停留 320ms（感知为一次短促但完整的加载动作），慢的时候自然衔接。

**A2 让 iframe 在 ready 之前不可见**（这是「课件自带动画先露脸」的根治）

```css
.stage__frame {
  visibility: hidden;   /* 非活动标签：不可见且不参与命中 */
  opacity: 0;           /* 活动但未就绪：也不可见 */
  transition: opacity var(--dur-2) var(--ease);
}
.stage__frame--active { visibility: visible; }
.stage__frame--ready { opacity: 1; }
```

`ContentStage` 里：

```tsx
className={
  'stage__frame' +
  (isActive ? ' stage__frame--active' : '') +
  (ready[tab.id] === true ? ' stage__frame--ready' : '')
}
```

*为什么*：`visibility: hidden` 的 iframe 内部照样执行脚本、画它的 loading 动画，但**屏幕上不可见**。ready 之后 200ms 淡入，与遮罩淡出重叠——用户看到的是「遮罩化开，内容已经完整在那里」。

**A3 交叉淡化，消除「闪一下」**

时间轴（`T` = 收到 ready 的时刻）：

```
0ms      遮罩立即挂载（opacity 0 → 1，200ms 淡入）
0–T      iframe 已挂载但 opacity 0 —— 用户只看得到遮罩，看不到课件自带的 spinner
T        iframe 开始 200ms 淡入；遮罩开始 200ms 淡出（两者重叠）
max(T,320)+200  遮罩卸载，iframe 完全可见
```

**A4 兜底不变**：`ready` 消息 + 3s 超时；iframe 被 LRU 卸载时 `ready` 一并清空（现有逻辑保留）。

### B · 图标尺寸

```css
.veil__mark { width: 88px; height: 88px; margin-bottom: 24px; }
.veil__logo { width: 88px; height: 88px; }
.veil__track { width: 280px; margin-top: 0; }   /* 保持 */
.veil__words { margin-top: 14px; }
```

| 关系 | 改前 | 改后 |
|---|---|---|
| 图标 : 字幕（65px） | 56 : 65（**更小**） | 88 : 65 ✅ |
| 图标 : 进度条 | 56 : 280 = 1:5 | 88 : 280 = 1:3.2 |
| 图标下间距 | 28px | 24px（图标变大后收紧，保持视觉密度） |

预览里同时给了 96 / 88 / 72 三档，可现场对比（见 §6 待选）。

### C · 昼夜切换重做

**C1 目标形态**（方向 B，预览中已可点）

```
点击
  ↓
① 把旧主题的底色冻结到 body（此时页面还是旧色，什么都没变）
  ↓
② 切 data-theme —— .layout 内部所有元素变成新配色，但被下一步的 clip 挡住
  ↓
③ .layout 的 clip-path 从 circle(0 在按钮圆心) 扩到 circle(R 在按钮圆心)，460ms
   圆外 = body 的旧底色；圆内 = 新主题的真实内容
  ↓
④ 动画结束清掉 inline style
```

```ts
export function sweepTheme(origin: HTMLElement | null, apply: () => void): void {
  const layout = document.querySelector('.layout') as HTMLElement | null;
  if (!origin || !layout || prefersReducedMotion()) {
    apply();
    return;
  }

  const rect = origin.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const radius = Math.sqrt(
    Math.pow(Math.max(cx, window.innerWidth - cx), 2) + Math.pow(Math.max(cy, window.innerHeight - cy), 2)
  );

  /* ① 旧底色冻结在 body 上：clip 之后圆外就是这一层 */
  const oldBg = getComputedStyle(document.body).backgroundColor;
  document.body.style.backgroundColor = oldBg;

  /* ② 换主题（内容已经全是新配色，被 clip 挡住看不到） */
  apply();

  /* ③ 新内容从按钮圆心扩开 */
  layout.style.clipPath = 'circle(0px at ' + cx + 'px ' + cy + 'px)';
  layout.style.willChange = 'clip-path';
  window.requestAnimationFrame(function () {
    layout.style.transition = 'clip-path 460ms cubic-bezier(.22,.61,.36,1)';
    layout.style.clipPath = 'circle(' + radius + 'px at ' + cx + 'px ' + cy + 'px)';
  });

  /* ④ 收尾 */
  window.setTimeout(function () {
    layout.style.transition = '';
    layout.style.clipPath = '';
    layout.style.willChange = '';
    document.body.style.backgroundColor = '';
  }, 520);
}
```

同时按钮自身：`Sun ↔ Moon` 两枚图标叠放交叉旋切（180ms，`rotate ±90° + scale`），配合一圈 44px 的按钮涟漪（`transform: scale` 的伪元素，不用 `box-shadow` 动画）。

**C2 为什么这次会不一样**

| | 旧实现 | 新实现 |
|---|---|---|
| 变色时机 | 先瞬时全屏变色 | 被 clip 挡住，随圆圈扩开才看见 |
| 动画对象 | 一块纯色圆盘 | `.layout` 这个真实内容层 |
| 观感 | 内容闪一下 → 纯色圆盘吞掉又吐出 | 新画面从按钮涌出，旧画面被裁掉 |
| 旧画面去向 | 不存在（已经变新色了） | 冻结成 body 旧底色，作为圆外的「底」 |

**C3 已知代价（诚实说明）**

`clip-path` 动画走的是**重绘**，不是合成层。1200×700 的 `.layout` 每帧重绘，Win7 无 GPU 加速时可能掉到 30fps 左右。缓解：
- 时长 460ms（不是 800ms），掉帧时也只是一小段
- 动画期间 `.layout` 只改 `clip-path` 一个属性，不引发重排
- `prefers-reduced-motion` 时直接切

**C4 备选方向 A**（预览里也能点）

不做圆形揭示，改为：点击时给全站加 `.theme-anim` 类 → 所有容器 `background-color / color / border-color` 260ms 过渡 → 320ms 后移除类。观感是「颜色整体化开」。压力最小（纯背景色过渡），但确实不如圆形揭示有「从按钮出发」的感觉。

---

## 5. 验收方式

| # | 检查 | 方法 | 通过判据 |
|---|---|---|---|
| 1 | 类型与构建 | `npm run typecheck` + `npm run build` | 0 error |
| 2 | 无白屏窗口 | 点开 CyberChef（58 MB），从点击起每 40ms 采样 `.veil` 是否存在 | **0ms 起就有遮罩**，不存在「点击后既无遮罩也无内容」的帧 |
| 3 | 看不到课件自带动画 | 同一过程采样 iframe 的 `opacity` | ready 之前 iframe `opacity` 恒为 0；截图里只出现宿主遮罩 |
| 4 | 不闪 | 点开一个 1 MB 小课件（加载 < 100ms） | 遮罩至少停留 320ms，不出现「一帧闪过」 |
| 5 | 交叉不跳 | 采样遮罩 opacity 与 iframe opacity | 两者在 ready 后的 200ms 内反向变化，无内容跳变 |
| 6 | 图标比例 | 量 `.veil__mark` 与 `.veil__words` 的实际宽度 | 88 > 65，且图标 ≥ 进度条长度的 1/4 |
| 7 | 昼夜揭示 | 点击切换，截图三帧（0 / 200ms / 460ms） | 圆内是**真实内容**（不是纯色），圆心在按钮上，结束后无残留 inline style |
| 8 | Chrome 80 | 禁用 API/CSS 扫描 | 0 命中（`clip-path: circle()` 是 Chrome 55+） |

不做：不逐课件截图、不给动画写单测、不做 10 万并发模拟。

---

## 6. 已选项与实现升级（2026-12-07）

| # | 结论 |
|---|---|
| **Q1** | 图标 **88px** |
| **Q2** | 昼夜切换选 **方向 B（圆形揭示）**，用户要求 1:1 对齐 MOSS |

为了让「1:1」尽可能成立，实现从计划里的「冻结 body 旧底色」**升级为旧画面快照层**：

```
① 先读一份当前（旧主题）的颜色令牌运行值
② cloneNode(.layout) 得到「旧画面」：令牌值写进它的 inline style 锁死配色；
   iframe 位置换成旧底色块（跨文档内容抓不到）；侧栏滚动位置跟着复制
③ 快照层 fixed 铺满视口（z-index 9998）—— 此刻屏幕上一个像素都还没变
④ apply() 切主题：真实 .layout 变新配色，但被快照层完全挡住
⑤ 真实 .layout 升到 z-index 9999，clip-path 从 circle(0 在按钮圆心) 扩到 circle(R)，
   时长取令牌 --dur-4
⑥ 收尾：移除快照层、清掉所有 inline style
```

差别的关键：旧画面的**侧栏、卡片、标签栏全部保持真容**，而不是塌成一块纯色 —— 这是 Chrome 80 能达到的最接近 MOSS 的形态。唯一破绽是舞台（iframe 内容无法快照，用旧底色块占位）。

### 额外的稳定性调整

- 遮罩底色从「默认透明 + 动画入场」改为**默认可见**（入场只做位移，不改透明度）：
  即使动画帧被节流（后台标签、低端机），遮罩也不会停在透明而变成白屏。
- `ready` 兜底 **3000 → 1200ms**：实测 60 个课件入口里 **只有 CyberChef 一个不引用 courseware-kit.js**
  （它是第三方应用打包的单文件 HTML，连 theme-boot 也没有），永远收不到 ready。
  3s 兜底叠加它自己的加载时间会让遮罩停留 5 秒以上。

## 7. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 遮罩改为**立即显示 + 最短停留 320ms**，取消 120ms 延迟 | 延迟是「白屏一下」的直接原因；防闪可以由最短停留更好地承担 |
| 2 | iframe 用 `opacity: 0`（而不是 `visibility: hidden`）挡到 ready | `visibility: hidden` 会让它完全不参与渲染，切回去时可能触发重新布局；`opacity` 只影响绘制，脚本与布局照常，切换更稳 |
| 3 | 昼夜切换走 clip-path 揭示，不做纯色覆层 | 纯色覆层永远只能做出「吞掉又吐出」，做不出「内容涌出」 |
| 4 | 冻结旧底色到 `body` | 圆外必须有东西兜底；旧主题的 `--bg-main` 与 `--bg-side`/`--bg-card` 同色系，塌陷突兀度低 |
| 5 | 460ms 而不是 800ms | clip-path 走重绘，时间越长掉帧越明显；460ms 在两个主题差异大时足够传达「扩散」 |
| 6 | 图标 88px（若你选 96/72 则以此类推） | 必须大于字幕 65px，同时不超过进度条的一半（280/2=140）太多 |

---

## 8. 风险点

| 风险 | 影响 | 缓解 |
|---|---|---|
| clip-path 在 Win7 掉帧 | 扩散过程不连贯 | 460ms 短时长 + 只改 `clip-path`；真机不达标则切方向 A |
| `body` 冻结底色可能与 `--bg-main` 有细微差异 | 圆外底色与边缘出现一条缝 | 取 `getComputedStyle(document.body).backgroundColor` 的真实值，不猜令牌 |
| 遮罩立即显示后，极快页面（< 100ms）会看到一次完整遮罩 | 观感略「重」 | 320ms 是最短停留，也是上限体验；比白屏闪好 |
| iframe `opacity` 过渡与 `visibility` 切换叠加 | 切回标签时可能有一次淡入 | `--ready` 状态在 LRU 卸载前保留；重新加载时会重新走一遍，属预期 |
| clip-path 期间 iframe 内部主题切换是异步的 | 圆圈扩到舞台时可能先看到旧色 | `apply()` 时同步发 `postMessage`，课件侧在同一帧应用；必要时把 clip 动画起点延后一帧 |

---

## 9. 参考资料

**项目内**
- 上一轮实现与实测：[`docs/plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)
- 遮罩实现：`src/components/LoadingVeil.tsx`
- iframe 可见性：`src/styles/app.css` `.stage__frame` / `.stage__frame--active`
- 昼夜切换：`src/lib/themeSweep.ts`、`src/hooks/useTheme.ts`
- 动效纪律：[`docs/01-tokens.md`](01-tokens.md) §9

**外部**
- `clip-path: circle()` 形状插值：Chrome 55+（本项目 Chrome 80 可用）
- View Transitions API：Chrome 111+，本方案不可用，已排除
