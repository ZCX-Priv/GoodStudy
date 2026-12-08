# 昼夜切换动画重构计划（对齐 SignalTV / MOSS 圆形揭示）

> 目标机：Windows 7 + Chrome 80（硬约束）；现代浏览器走能力增强分支。
> 状态：**已批准并执行完毕**（2026-12-07）。实际改动、与计划的偏差、验证证据见文末 §9。

---

## 1. 任务摘要

把宿主（GoodStudy）的昼夜切换从「一版能跑的圆形扩散」重构成两份实现、一个入口：

| 分支 | 触发条件 | 实现 | 观感基准 |
|---|---|---|---|
| **VT 分支** | `document.startViewTransition` 存在（Chrome 111+ / 新内核） | 1:1 复刻 SignalTV 的 View Transitions 方案：浏览器自己给新旧主题各拍一张快照，只对新快照的 `::view-transition-new(root)` 做 `clip-path` 圆形揭示 | 与 MOSS/SignalTV 完全一致，舞台 iframe 天然被拍进快照，**零克隆、零重绘、零占位块** |
| **Legacy 分支** | Chrome 80 / Win7（无 VT） | 保留现有「克隆旧画面 + 舞台位旧底色块 + 对 `.layout` 做 `clip-path` 圆形揭示」的机制，但把 13 处已知缺陷全部修掉 | 尽可能接近 VT 分支；舞台按既定取舍用旧底色块占位 |

两条分支共用一个入口 `sweepTheme(origin, apply)` 与同一套时长/缓动令牌，`useTheme` 与组件层不动。

**不在范围内**：新增「跟随系统」三态、改颜色令牌、改课件套件（`courseware-kit.*`）的视觉、改 iframe 内主题同步协议。

---

## 2. 现状分析

### 2.1 SignalTV 侧（研习结论：需要复刻的每一个细节）

| # | 细节 | 证据 |
|---|---|---|
| 1 | 用 `document.startViewTransition(cb)`，把 `data-theme` 写入 + React 状态更新**放进 cb 内**执行，才能被拍进「新主题」快照 | `src/lib/themeTransition.ts:54`、`src/store/useStore.ts:814-817` |
| 2 | 时长常量 `REVEAL_DURATION_MS = 500`，缓动 `ease-in-out`（起收都软），不是线性、不是 ease-out | `src/lib/themeTransition.ts:25,68` |
| 3 | 在 `transition.ready` 之后，对 `document.documentElement` 用 WAAPI 动画 `clipPath: circle(0px at x y) → circle(Rpx at x y)`，`pseudoElement: '::view-transition-new(root)'` | `themeTransition.ts:55-71` |
| 4 | 原点缺省 = 视口中心（系统主题自动切换没有点击坐标） | `themeTransition.ts:46-47`、`useStore.ts:959-963` |
| 5 | 终态半径 = 原点到**视口最远角**的距离：`hypot(max(x, W-x), max(y, H-y))`，保证圆恰好铺满 | `themeTransition.ts:49-52` |
| 6 | CSS 侧只做三件事：关掉浏览器默认交叉淡化（`animation: none`）、把 `mix-blend-mode: plus-lighter` 复位成 `normal`、旧快照 `z-index:1` 新快照 `z-index:2` | `src/index.css:408-419` |
| 7 | 连续快速切换时上一轮被 skip，`ready` 会 reject，用 `.catch(()=>{})` 吃掉，属正常流程 | `themeTransition.ts:72-74` |
| 8 | 渲染值没变（如 dark → system 且系统本就是 dark）时**直接跳过过渡**，避免无意义的快照定格 | `useStore.ts:807-811` |
| 9 | `applyTheme` 内同步做三件事：写 `<html data-theme>`、同步 `meta[name=theme-color]`、写 localStorage 缓存（供首屏内联脚本读，防 FOUC） | `useStore.ts:172-187`、`index.html:201-230` |
| 10 | 原点取值：指针点击用 `e.clientX/clientY`；键盘触发（`e.detail === 0`）退回按钮几何中心 | `src/components/SettingsPanel.tsx:196-204` |
| 11 | 「减弱动态效果」直接跳过 VT（纯装饰动效不豁免） | `themeTransition.ts:40` |
| 12 | 设计动机（值得抄进注释）：旧方案 `html.theme-anim *` 强制全元素 0.3s 颜色过渡，`background/box-shadow/color` 都是 paint 属性→大 DOM 逐帧全量重绘；渐变背景不可插值→快慢撕裂；`opacity !important` 会劫持无关动画 | `themeTransition.ts:5-9` |

### 2.2 GoodStudy 侧（现状与缺陷）

现有实现：`src/lib/themeSweep.ts`（171 行）→ 克隆 `.layout` → 锁旧令牌色 → iframe 换旧底色块 → 快照 `z-index:9998` 垫底 → `.layout` 提成 `position:relative; z-index:9999` 并 `clip-path` 从 `circle(0)` 扩到 `circle(R)`。

**已确认的缺陷清单**（逐条都已定位到行）：

| # | 缺陷 | 证据 | 影响 |
|---|---|---|---|
| D1 | `data-theme` 不是同步写入：`apply()` 里只 `setThemeState()`，真正的属性写入在 `useEffect` 里，晚于首帧 | `src/hooks/useTheme.ts:32-40`、`themeSweep.ts:155-157` | 揭示开头几帧圆内可能仍是旧色（撕裂） |
| D2 | 舞台瞬间变纯色块：克隆层把 iframe 换成 `--bg-main` 色块，t=0 起整块舞台空白 | `themeSweep.ts:75-87` | 观感上「舞台内容先消失再长回来」 |
| D3 | 快照内 CSS 动画从头重播（克隆不保留动画进度，`.tree-children > *` 的 `unfold-in` 带 `both`） | `themeSweep.ts:73`、`app.css:570-588` | 快照可能在旧画面里闪一下入场动画 |
| D4 | 侧栏滚动同步**实际失效**：在克隆仍脱离文档时设 `scrollTop`，元素没有布局，值被钳到 0 | `themeSweep.ts:104-108` | 侧栏滚到底时切换，快照里的列表跳回顶部 |
| D5 | 标签栏横向滚动没同步（`.tabbar` 是 `overflow-x:auto`） | `app.css:331-340` | 同上，横向错位 |
| D6 | 无重入保护：连点会叠加多个快照层与清理定时器 | `themeSweep.ts:149,161,166` | 快照残留 / 界面卡在旧画面 |
| D7 | 揭示期间各元素自带颜色过渡照常启动（`.card .12s`、`.tab .14s`、`.sidebar .25s`、`.tool-btn .15s`） | `app.css:15,101,247,261,360,405,435,606` | 圆内出现「颜色还在渐变到半途」的撕裂 |
| D8 | 缓动与 SignalTV 不一致（当前 `cubic-bezier(.22,.61,.36,1)` = ease-out） | `themeSweep.ts:162` | 少了「先蓄力再铺开」的节奏 |
| D9 | 克隆未去 `id`：`cloneNode(true)` 把 id 原样复制进文档 | `themeSweep.ts:73` | 快照存活期间 `getElementById` 可能命中克隆 |
| D10 | 快照未设 `aria-hidden` / 未限制栅格范围（无 `contain`） | `themeSweep.ts:95-102` | 屏幕阅读器重复朗读；栅格范围按视口算 |
| D11 | 揭示中途 resize / 滚动无收尾，clip 坐标会失真 | 全文 | 偶发错位 |
| D12 | 无能力分支：现代浏览器也走克隆路径，白白丢掉 VT 的零成本观感 | 全文 | 违背「VT 可用就该用」 |

**关键约束（来自本仓库文档，不是我的猜测）**

- Chrome 80 无 `startViewTransition`、无 `:is/:where`、无 `inset`、无 flex `gap`、无 `:focus-visible`、禁 `backdrop-filter`（`docs/05-chrome80.md:10-19`）。
- `clip-path: circle()` 插值 Chrome 55+ 可用，**但走重绘不是合成层**；`plan-loading-theme-fix.md:251` 明确记了「Win7 无 GPU 加速时可能掉到 30fps」。
- 只动 `transform` / `opacity` 是动效纪律，`will-change` 只在动画期间加、结束即撤（`docs/01-tokens.md:177-182`）。
- 时长令牌 `--dur-4: 420ms` 就是给「昼夜切换的圆形扩散」用的（`docs/01-tokens.md:173`、`tokens.css:49`）。
- 课件 iframe 里 `body.cw` 自带 `transition: background-color/color 180ms`（`courseware-kit.css:154-164`），所以舞台换色本来就不是瞬切。
- 宿主静态 `z-index` 只有 `.veil: 6`，且被 `.stage { contain: layout paint }` 关在舞台内（`app.css:690-704`）→ 快照层 9998/9999 不会与任何宿主层冲突。
- `body { overflow: hidden }`、`.layout` 左上角即视口 `(0,0)`（`base.css:13-21`、`app.css:2-6`）→ clip 坐标可直接用视口坐标，无需换算。

---

## 3. 涉及文件 / 模块

| 文件 | 改动性质 | 说明 |
|---|---|---|
| `src/lib/themeSweep.ts` | **重写**（对外 API 不变） | 能力分支 + Legacy 路径修复 + 统一时长/缓动 |
| `src/hooks/useTheme.ts` | 改 | `apply()` 内同步写 `data-theme`；iframe 回传的 `setTheme` 也走揭示（原点=视口中心） |
| `src/styles/app.css` | 增 | `html.is-theme-snap` 过渡抑制、`.theme-snap` 快照层基础样式、`::view-transition-*` 规则 |
| `src/styles/tokens.css` | 增 1 个令牌 | `--ease-reveal: ease-in-out` |
| `resources/_shared/courseware-kit.css` | 增 1 个令牌 | 与上同值（令牌表要求两边逐项一致，课件侧不使用该令牌） |
| `docs/01-tokens.md` | 改 §9 | 登记 `--ease-reveal` 与揭示用 `--dur-4` |
| `docs/05-chrome80.md` | 增 1 条 | 记「View Transitions 分支在 Chrome 80 不生效，走 Legacy 回退」 |
| `src/components/Sidebar.tsx` | 增 1 个属性 | 主题按钮加 `data-theme-toggle`，供非点击路径取原点（可选） |
| `docs/plan-theme-reveal-refine.md` | 本文 | — |

**不动**：`App.tsx` 的 iframe 主题广播、`ContentStage.tsx`、`courseware-kit.js` 的协议、`theme-boot.js`、`resources/**` 的 53 个课件。

---

## 4. 分步执行方案

### Step 1　令牌与文档先行（先立规矩，再写代码）

1. `tokens.css` 与 `courseware-kit.css` 同期新增 `--ease-reveal: ease-in-out;`（放在 `--dur-4` 之后）。
2. `docs/01-tokens.md` §9 增一行：`--ease-reveal` = 圆形揭示专用缓动，与 `--dur-4` 配对；说明「与 SignalTV 的 `ease-in-out` 同值，起收都软」。
3. `docs/05-chrome80.md` 增一条：View Transitions 是 Chrome 111+，Chrome 80 走 Legacy 分支（代码内有能力判断，不需要 polyfill）。

**为什么**：本仓库的硬规矩是「先改 docs/01-tokens.md，再同步两个 CSS」（`courseware-kit.css:6`）。令牌先落地，后续代码只引用不写字面量。

### Step 2　重写 `src/lib/themeSweep.ts`（核心）

对外签名保持 `sweepTheme(origin: HTMLElement | null, apply: () => void): void`，内部三段。

**2.1 公共入口**

```
sweepTheme(origin, apply):
  1) 若 reduced-motion → apply() 返回（两分支都跳过）
  2) 若已有进行中的揭示 → 先 finishNow()（同步收尾上一轮）
  3) if (document.startViewTransition) runViewTransition(...) else runLegacy(...)
```

**2.2 VT 分支（1:1 复刻 SignalTV）**

- `const d = document.documentElement`、读 `--dur-4`（失败回退 420）、读 `--ease-reveal`（失败回退 `ease-in-out`）。
- 圆心：`origin` 的 `getBoundingClientRect()` 中心；退化矩形或完全在视口外 → 视口中心。
- 半径：`Math.hypot(Math.max(x, W - x), Math.max(y, H - y))`。
- `const t = document.startViewTransition(apply)`；`t.ready.then(() => document.documentElement.animate({clipPath: [circle(0), circle(R)]}, {duration, easing, pseudoElement: '::view-transition-new(root)'})).catch(() => {})`。
- 同帧加 `is-theme-snap`（抑制逐元素颜色过渡），`transition.finished.then/catch` 里移除。
- **注意**：此分支不加任何快照层、不碰 `.layout`，舞台 iframe 由浏览器自己拍进快照 → 满足「Chrome 100+ 复刻完整效果」。

**2.3 Legacy 分支（Chrome 80，保留现有机制但修完 D1–D12）**

顺序严格如下（每一步都有原因）：

1. `document.documentElement.classList.add('is-theme-snap')` —— 先掐掉全站颜色过渡，保证克隆读到的是「稳定的旧态」（修 D7）。
2. 读旧令牌：`getComputedStyle(documentElement)` 取 `COLOR_VARS` 全量（沿用现有清单，不新增硬编码色值）。
3. `createSnapshot()`：
   - `layout.cloneNode(true)`；
   - 去掉所有 `id`（修 D9）、`aria-hidden="true"`、`pointer-events:none`、`contain: paint`（修 D10）；
   - iframe 换成 `--bg-main` 旧色块（保持现状，用户已确认）；
   - 把旧令牌值写进克隆根的内联 style（锁色）；
   - 克隆内 `animation: none !important; transition: none !important`（修 D3）。
4. 插入 `body`：`position:fixed; top/left:0; width/height:100%; z-index:9998`。
5. **同步滚动**：`void clone.offsetHeight` 强制布局（否则 scrollTop 无效）→ 设 `.sidebar__scroll.scrollTop` 与 `.tabbar.scrollLeft`（修 D4、D5）。
6. `.layout` 提层：`position:relative; z-index:9999`。
7. `apply()` —— 内部**同步**写 `data-theme`（修 D1；见 Step 3）。
8. 设 `clip-path: circle(0px at cx cy)`、`will-change: clip-path`；读一次 `layout.offsetWidth` 提交起点（比双 rAF 稳，且 rAF 冻结时不会卡住）。
9. 一个 rAF 内设 `transition: clip-path <dur>ms <ease>`，并把 `clip-path` 改成 `circle(Rpx at ...)`。
10. 收尾：`transitionend`（一次性）+ `setTimeout(dur + 120)` 双保险 → 清内联（`transition/clipPath/willChange/position/zIndex`）、移除快照、移除 `is-theme-snap`、清理 generation。
11. `window` 的 `resize` 监听：揭示期间触发 → 立即 `finishNow()`（修 D11）。
12. **重入**：模块级 `active` 句柄 + 自增 `generation`；新揭示开始前先 `finishNow()`（修 D6）。

### Step 3　`useTheme.ts` 改造

- 新增内部 `applyThemeAttr(next)`：`documentElement.setAttribute('data-theme', next)` + `localStorage.setItem`（try/catch），**同步执行**。
- `toggle(origin)`：`next = theme === 'dark' ? 'light' : 'dark'`；`next === theme` 直接 return（对齐 SignalTV 细节 #8）；`sweepTheme(origin, () => { applyThemeAttr(next); setThemeState(next); })`。
- `setTheme(next)`（课件 iframe 回传的那条路）：不再直接 `setThemeState`，改成 `sweepTheme(null, () => {...})`，`origin = null` → 视口中心（无点击坐标，与 SignalTV 系统主题分支同语义）。
- 保留 `useEffect` 里写 `data-theme` 的那段作为**幂等兜底**（首屏初始化与异常路径仍需要它）。

### Step 4　`app.css` 增补

```css
/* 揭示期间：掐掉逐元素颜色过渡，避免圆内颜色停在半途（D7）。
   不用 animation: none —— 入场动画带 both，掐掉会停在首帧。 */
html.is-theme-snap *,
html.is-theme-snap *::before,
html.is-theme-snap *::after {
  transition: none !important;
}

/* 旧画面快照层：fixed 铺满、不吃事件、栅格不出界 */
.theme-snap {
  position: fixed;
  top: 0; right: 0; bottom: 0; left: 0;   /* 不用 inset：Chrome 87+ */
  z-index: 9998;
  pointer-events: none;
  contain: paint;
  overflow: hidden;
}

/* VT 分支：只关默认交叉淡化，扩散动画由 JS 全权驱动（对齐 SignalTV） */
::view-transition-old(root),
::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
::view-transition-old(root) { z-index: 1; }
::view-transition-new(root) { z-index: 2; }
```

`@media (prefers-reduced-motion: reduce)` 段不动（JS 守卫已跳过；现有 0.01ms 规则继续管其余动效）。

### Step 5　本地双分支可测开关

Chrome 80 真机没法跑 VT 分支，本地 Chrome 145 又默认会走 VT —— 两边都要能测：

- `localStorage['courseware-reveal-force'] = 'legacy' | 'vt'`（读不到就走能力判断）。
- 仅用于验证，不写进 UI、不影响用户。

**为什么**：否则 Legacy 分支的 12 处修复在本机根本跑不到，等于没验。

### Step 6　验证与实测

见 §5。

---

## 5. 验收方式

### 5.1 工程验证（确定性）

1. `npm run typecheck`（`tsc --noEmit`）通过。
2. `npm run build` 通过（含 `tsc` + `vite build` + precompress）。
3. 代码扫描：新增代码里不出现禁用特性 —— 无 `inset:`、无 `:is/:where`、无 `?.` 之外的新语法、无逻辑赋值（`||=`）、无 `Array.prototype.at`。
4. 两分支各跑一次：`localStorage['courseware-reveal-force']='legacy'` / `'vt'`，确认都能正常切换且无残留快照。

### 5.2 目视验收（主观性 → 按 brief 对照）

逐条对照 SignalTV 观感，全部满足才算过：

| # | 检查点 | 判据 |
|---|---|---|
| V1 | 起手 | 圆从主题按钮中心长出，半径 0 时**屏幕零变化**（无闪白/闪黑/闪旧） |
| V2 | 边缘 | 圆边缘是硬边（无羽化、无双层重影），旧画面在圆外**保持静止** |
| V3 | 覆盖 | 半径终值恰好铺满四角，收尾后画面与直接换主题逐像素一致 |
| V4 | 圆内 | 圆内元素颜色**终态到位**，没有「渐变到一半」的尾巴（D7 已修） |
| V5 | 图标 | 太阳/月亮图标在揭示期间**直接到位**，不做旋切（过渡被抑制的预期副作用） |
| V6 | 侧栏 | 侧栏滚到底部时切换，快照中的列表位置与真实一致（D4 修好） |
| V7 | 标签栏 | 标签栏横向滚动后切换，快照不横向错位（D5 修好） |
| V8 | 连点 | 1 秒内连点 5 次：不叠层、不残留、最终主题正确、无卡死（D6） |
| V9 | 减弱动效 | 系统开「减少动态效果」→ 直接瞬切，无快照层 |
| V10 | 键盘 | 侧栏折叠态下 Tab 到主题按钮按 Enter：不报错、圆心落在视口内（兜底生效） |
| V11 | 首页 | 首页（无 iframe）切换：整个画面都被圆擦入 |
| V12 | 课件页 | 打开课件后切换：舞台按既定取舍出现「旧底色块占位」（Legacy）；VT 分支下舞台内容参与圆形揭示 |

### 5.3 性能验证（目标机：Win7 + Chrome 80）

1. 在目标机开 DevTools Console，跑计划附带的帧间隔采样片段（toggle 前开始采样、结束后打印 `p50 / p95 / 掉帧数`）。
2. 判据：**p50 ≤ 20ms（≈50fps）、p95 ≤ 34ms、单次揭示丢帧 ≤ 3 帧**。
3. 对照基线：先在**当前实现**上测一遍同样的数字，重构后必须**不劣于**基线（预期更优：少一层实时重绘 + `contain: paint` 缩小栅格范围）。
4. 若 Legacy 分支在目标机上不达标：按 §7 的降级阶梯逐级降，不擅自换架构。

---

## 6. 假设与决策

| # | 决策 | 依据 | 备选与为何不选 |
|---|---|---|---|
| A1 | 双分支：VT 优先，Legacy 回退（用户明确要求「chrome80+ 正常换色，chrome100+ 再复刻效果」） | 用户答复 | 单一 Legacy 路径会永久放弃现代浏览器的完整观感 |
| A2 | Legacy 保留「对 `.layout` 做 clip-path + 舞台旧底色块占位」 | 用户选择「复刻现状」 | 见 A3/A4 |
| A3 | 不改成「遮罩旧快照（mask）+ 实时外壳」架构 | 该架构能让舞台全程不空，但要引入 `-webkit-mask-image` 逐帧重写，本仓库文档未登记其可用性（`05-chrome80.md:3-4` 明确「不在禁用表 ≠ 可用」） | 用户已选现状复刻；不想为未登记特性赌 Win7 |
| A4 | 不引入「旧色薄纱（dip to color）」盖住舞台换色 | 多一层全舞台覆盖，且必须实机确认不显「闪一下」；用户未选 | 观感上限更高，但风险与成本不在本次范围 |
| A5 | 时长 420ms（`--dur-4`）+ `ease-in-out`（新增 `--ease-reveal`） | 用户选择；420 是文档写定的令牌值，不新增时长令牌 | 500ms 需改令牌并同步三处 + 文档，收益只是「完全一样」 |
| A6 | 揭示期间**关闭**宿主全站颜色过渡（`is-theme-snap`） | 用户选择；消除圆内「颜色停在半途」的撕裂 | 保留过渡会出现 120–260ms 的半途色，与 VT 的快照语义矛盾 |
| A7 | 舞台 iframe 主题在揭示开始即切换（不延迟） | 保持现有广播时序（`App.tsx:47-58`），不动跨文档协议，风险最小 | 延迟到揭示中段需要同时推迟 `localStorage` 写入（否则 iframe 的 `storage` 监听会提前换色），改动面扩散到持久化链路 |
| A8 | 圆心兜底：退化矩形 / 完全在视口外 → 视口中心 | 侧栏折叠时主题按钮不可见（`.sidebar--collapsed { width: 0 }`），键盘仍可触发 | 用按钮外接矩形会在折叠态得到视口外坐标，clip 全黑 |
| A9 | 默认不写"性能看门狗"自动降级 | 用户反感冗余防御性检查；先拿到实测数据再决定是否需要 | 若 §5.3 不达标，再作为独立小改提案 |
| A10 | 快照与实时层都用视口坐标算 clip | `body{overflow:hidden}` + `.layout` 左上角在 `(0,0)`，两套坐标同值 | 做坐标换算只会引入错误来源 |

---

## 7. 风险点与注意事项

| # | 风险 | 触发条件 | 应对（按优先级） |
|---|---|---|---|
| R1 | Legacy 分支 `clip-path` 每帧重绘 `.layout`（内含 iframe），Win7 可能掉到 30fps | 舞台有 1 个可见 iframe + 5 个隐藏 iframe 同时挂载 | ① 快照层 `contain: paint` 缩小栅格；② `will-change` 只在动画期间挂；③ 揭示期间 `is-theme-snap` 已砍掉逐元素过渡；④ 若仍不达标 → 降级阶梯：420ms → 320ms → 舞台占位块换成单色（不再克隆侧栏）→ 直接瞬切 |
| R2 | 对 `.layout` 加 `position:relative` 会把它变成 fixed 后代的包含块 | 目前 `.layout` 内无 `position:fixed` 后代（`.veil` 是 absolute 且在 `.stage` 内） | 改完扫一遍 `position: fixed` 声明；若将来引入 fixed 浮层，改用不依赖定位的层级方案 |
| R3 | 克隆整个侧栏（含全部树节点）本身的 paint 成本 | 侧栏节点多、已展开多层 | 快照插入与 `apply()` 同帧完成，用户看不到这一帧；若实测首帧卡顿 → 只克隆可视区（`contain` 已限栅格），或退化成单色占位 |
| R4 | 揭示期间点击穿透/失效 | 快照 `pointer-events:none`，但 `.layout` 被 clip 后圆外区域不可命中（Legacy 特有） | 420ms 内接受；不额外加逻辑 |
| R5 | VT 分支里 iframe 在快照中的呈现不确定（同源同进程预期正常，跨进程/远程课件可能空白） | 现在 60 个课件全本地同源（`resources.ts:50-52`，无 `url` 远程项） | 真机/本地各验证一次；若舞台在快照中空白 → VT 分支局部降级：舞台区域不做快照（后续独立提案） |
| R6 | `transitionend` 不触发导致快照不撤 | 过渡被打断 / 后台标签节流 / reduced-motion | `setTimeout(dur+120)` 双保险（沿用现有思路，`useUnfold.ts:68-78` 同款理由） |
| R7 | 揭示期间页面被 resize/缩放 | 用户拖窗口 / 系统 DPI 变化 | `resize` 监听即时 `finishNow()`（清快照、跳终态） |
| R8 | 课件 iframe 内部颜色过渡不受 `is-theme-snap` 影响（跨文档） | 必然 | 属预期：舞台本就按现状处理（A2/A7） |
| R9 | 快照期间 `:hover` 状态与实时层不一致 | 揭示中鼠标移到侧栏条目 | 420ms 内可忽略；不做额外同步 |
| R10 | 硬编码色值违规 | 任何颜色写死 | 只允许「运行时从令牌读值再写内联」（现有 `COLOR_VARS` 机制），代码里不出现新色值字面量 |
| R11 | Chrome 80 语法/特性回退 | `inset`、`:is`、逻辑赋值、`Array.at`、顶层 await | 新增代码逐条自查；`tsc` 不管 CSS，CSS 侧靠人工核对 §5.1 第 3 条 |

---

## 8. 参考资料

- SignalTV 复刻源：`C:\Users\赵晨旭\Desktop\SignalTV-main\src\lib\themeTransition.ts`（1–75 行）、`src\index.css`（394–419 行）、`src\store\useStore.ts`（797–818、951–965 行）、`src\components\SettingsPanel.tsx`（194–207 行）、`index.html`（195–230 行）。
- 本项目现有实现：`src\lib\themeSweep.ts`、`src\hooks\useTheme.ts`。
- 约束文档：`docs\05-chrome80.md`、`docs\01-tokens.md`（§9 动效）、`docs\02-layout.md`、`docs\skill\design-system\SKILL.md`。
- 历史决策：`docs\plan-loading-theme-fix.md`（clip-path 方案取舍与 30fps 风险，86–90、251、296 行）、`docs\plan-perf-and-microanim.md`（433、245–246 行）。
- 样式事实：`src\styles\app.css`（2–28、331–340、445–478、690–704、849–868）、`src\styles\tokens.css`（46–51）、`resources\_shared\courseware-kit.css`（154–164）、`resources\_shared\theme-boot.js`。

---

## 9. 执行记录（2026-12-07）

### 9.1 实际改动

| 文件 | 改了什么 |
|---|---|
| `src/lib/themeSweep.ts` | 重写：能力分支（VT / Legacy）、`geometry()` 统一算圆心与到最远角的半径、`readColors()` 现读 31 个令牌、快照去 id / 去可聚焦 / `aria-hidden` / `contain`、`syncScroll()` 插入后强制布局再同步侧栏 `scrollTop` + 标签栏 `scrollLeft`、`activeFinish` + `generation` 重入保护、`resize` 即时收尾、`transitionend` + `setTimeout(dur+120)` 双保险 |
| `src/hooks/useTheme.ts` | `applyThemeToDocument()` 同步写 `data-theme` + localStorage；`commit()` 先同步 DOM 再提交 state（并同步 `themeRef`）；`toggle` / `setTheme` 都走 `sweepTheme`；`useEffect` 降级为幂等兜底 |
| `src/styles/app.css` | `html.is-theme-snap .layout *` 过渡抑制、`.theme-snap` 快照层、`.theme-snap *` 动画/过渡归零、`::view-transition-*` 三组规则；`.veil--off` 补 `opacity: 0` 基态 |
| `src/styles/tokens.css` / `resources/_shared/courseware-kit.css` | 各增 `--ease-reveal: ease-in-out` |
| `docs/01-tokens.md` | §1 补 `--ease-*` 命名；§9 补 `--ease-reveal` 行 + 与 `--dur-4` 成对说明 +「为什么不是 `--ease-out`」 |
| `docs/05-chrome80.md` | §1 禁用表补 `::view-transition-*` / `startViewTransition()`；新增 §1.1「昼夜圆形揭示的双分支」 |
| `src/components/Sidebar.tsx` | 主题按钮加 `data-theme-toggle`（供课件回传主题时取圆心） |

### 9.2 与计划的 4 处偏差（都有理由，非妥协）

1. **过渡抑制选择器收窄为 `html.is-theme-snap .layout *`**（计划写的是全站 `*`）。
   原因：`.layout` 身上的圆形揭示是靠 **inline** `transition` 驱动的，而作者样式的 `!important` 会盖掉 inline 声明 —— 用 `*` 会把揭示自己掐掉。实测已验证收窄后揭示正常。
2. **VT 分支的收尾不只等 `ViewTransition.finished`**，改成以「我们自己那个 WAAPI 动画的 `finished`」为准，并在收尾时 `skipTransition()` 拆伪元素树。
   原因：实测 `ViewTransition.finished` 比揭示本身晚约 360ms（420ms 的揭示要到 ~780ms 才收尾），那段时间 `is-theme-snap` 会压着全站 hover 过渡，伪元素树还会压着实时页面让 hover 看不见。
3. **`setTheme`（课件 iframe 回传主题）的原点取主题按钮**，不是计划里写的视口中心。
   原因：圆心落在内容区（视口中心就在舞台里）看着像"从页面中间炸开"，而按钮才是用户心里的开关；加了 `data-theme-toggle` 之后取得到，取不到仍会退回视口中心。
4. **`.veil--off` 补一条 `opacity: 0` 基态**（计划外）。
   原因：快照层会把克隆体内的动画全部掐掉（冻结一帧），没有基态值的话，正在淡出的加载遮罩会在快照里退成 `opacity: 1` 实出一块。

### 9.3 验证证据

**工程验证**
- `npm run typecheck` 通过；`npm run build` 通过（`tsc` + `vite build` + precompress，52 modules）。
- 禁用语法扫描：`src/lib/themeSweep.ts`、`src/hooks/useTheme.ts`、`src/components/Sidebar.tsx` 内 0 命中 `||=` / `&&=` / `??=` / `.at(` / `replaceAll(` / `Object.hasOwn` / `structuredClone` / `Promise.any`。
- 禁用 CSS 扫描：新增段 0 命中 `inset:` / `:is(` / `:where(` / `aspect-ratio` / `backdrop-filter`（唯一命中是既有注释里提到 `:focus-visible`）。
- 产物核对：`dist/assets/index-*.css` 含 `is-theme-snap`、`theme-snap`、`view-transition-new`、`--ease-reveal`（`clip-path` 不在 CSS 里是对的，它由 JS 写成 inline）。

**运行时验证（本地 Chrome 145，`localStorage['courseware-reveal-force']` 双分支各跑一次）**

| 项 | 结果 |
|---|---|
| 令牌读取 | `--dur-4`=420ms、`--ease-reveal`=ease-in-out |
| VT 分支 | `getAnimations()` 抓到 `::view-transition-new(root)`，duration 420、easing `ease-in-out`、首帧 `circle(0px at 245.6px 40px)`（圆心 = 主题按钮中心）；`is-theme-snap` 在揭示结束时摘除；无残留层 |
| VT 分支·舞台 | 3000ms 慢放截图：圆外旧画面里**课件内容完整可见** → iframe 被拍进了快照（R5 已解） |
| Legacy 分支 | 快照层 `aria-hidden=true`、`id` 0 个、`tabindex="-1"` 89 个、`contain: paint`、`pointer-events: none`、`z-index: 9998`、`position: fixed`；`--bg-main` 锁定为旧值 `#ffffff` |
| Legacy·滚动同步（D4） | 侧栏 `scrollTop=120` 时快照内同为 120（旧版这里是 0） |
| Legacy·舞台占位（D2，用户选定） | iframe 被替换为 `DIV`，底色 `rgb(24,26,30)` = 旧主题 `--bg-main` |
| Legacy·几何（A10/细节 5） | vw=1536、vh=682、圆心 (245.6, 40) → 半径 1441.28 = √(1290.4² + 642²)，与公式一致 |
| 连点重入（D6） | 420ms 内连点 3 次：任一时刻快照层数恒为 1；结束 0 层、类已摘、inline 已清、主题为 3 次后的正确值 |
| 减弱动效（V9） | 替换 `matchMedia` 使 reduce 命中：直接瞬切，0 快照层、无 `is-theme-snap`、无 clip |
| 清理 | 收尾后 `.layout` 的 `clipPath / transition / willChange / position / zIndex` 全部为空 |

### 9.4 目标机帧率实测片段

Win7 + Chrome 80 上把下面这段粘进 DevTools Console，然后点一次主题按钮；它会自己采帧、等揭示结束后打印结果：

```js
(function () {
  var frames = [];
  var last = 0;
  var running = true;
  function tick(t) {
    if (last) frames.push(t - last);
    last = t;
    if (running) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  document.querySelector('[data-theme-toggle]').click();
  setTimeout(function () {
    running = false;
    frames.sort(function (a, b) { return a - b; });
    var p = function (q) { return Math.round(frames[Math.min(frames.length - 1, Math.floor(frames.length * q))] || 0); };
    var jank = 0;
    for (var i = 0; i < frames.length; i += 1) if (frames[i] > 34) jank += 1;
    console.log('帧数=' + frames.length + ' p50=' + p(0.5) + 'ms p95=' + p(0.95) + 'ms 丢帧(>34ms)=' + jank);
  }, 900);
})();
```

判据：`p50 ≤ 20ms`、`p95 ≤ 34ms`、丢帧 ≤ 3。不达标就按 §7 R1 逐级降。

### 9.5 仍未验证 / 留给目标机

1. **Win7 + Chrome 80 真机的帧率**：本机没有 Chrome 80 环境（`docs/05-chrome80.md:97-101` 也这么说）。用 §9.4 的片段实测；不达标就按 §7 R1 的降级阶梯走。
2. **VT 分支在跨进程 / 远程课件上的快照**：本仓库当前 60 个课件全同源，已验证被拍进快照；将来若引入 `item.url` 远程课件，需重测（R5）。

