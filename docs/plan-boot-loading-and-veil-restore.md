# 计划 · 首屏加载页（boot loading）+ 课件遮罩回滚

> 状态：待确认（规划模式产出，除本文件外未改动任何文件）
> 日期：2026-12-08
> 取代：[`plan-courseware-loading-progress.md`](plan-courseware-loading-progress.md)（我把对象搞错了：那一轮做的是**课件 iframe 遮罩**，用户要的是**整个 Web 应用的首屏**）

---

## 1. 任务摘要

两件事，一次交付：

| 编号 | 任务 | 目标 |
|---|---|---|
| **A** | 回滚课件遮罩 | 把课件 iframe 的 loading 恢复成原来的样子（88px 图标 + 摆动条 + 三词滚动字幕），卸掉我上一轮加的百分比与标题行；保留两项不可见健壮性修复 |
| **B** | 新增首屏加载页 | 给**整个 Web 应用**加一个首屏 loading：图标 →「交互式课件」→ 真实进度条 →「加载中 · N%」，在 React 首帧绘制完成后淡出交接 |
| **C** | 规避「冲上 80% 后卡住」 | 把上一轮的根因在我自己的代码里彻底掐掉，并用一套可验证的规则保证「先快后慢、不卡住、完成必到 100%」 |

---

## 2. 现状分析

### 2.1 「每次都冲上 80% 然后就卡住」的根因（代码级，我的缺陷）

上一轮 `src/lib/loadProgress.ts` 的 `computePercent()`：

```ts
const ratio = s.resTotal > 0 ? Math.min(1, s.resDone / s.resTotal) : 1;   // ← 分母为 0 时写死成 1
return P.interactive + Math.round(ratio * span);                          // 30 + 1 * 50 = 80
```

两个问题叠在一起：

1. **分母为 0 直接顶格**。`collectResources()` 统计的是 `img` / `link[rel~=stylesheet]` / `video,audio`。仿真页、CyberChef 这类"脚本生成 DOM"的课件，在 `readyState === 'interactive'` 那一刻一张图都还没插进文档 → `resTotal = 0` → `ratio` 被写成 1 → **一步 30 → 80**。
2. **80 之后是两个稀疏里程碑**：`onLoad`（86）与 `ready`（100）。CyberChef 不引 `courseware-kit.js`，只能等 `onLoad` 后 1.2s 兜底 —— 于是**停在 80% 一秒以上**。

所以用户的观感（冲上 80 → 卡住）是必然结果，不是偶发。**首屏方案必须从规则上排除这两类错误**（见 §4 B3 的三条硬规则）。

### 2.2 首屏现在的样子（没有任何加载反馈）

`index.html`（源码与 `dist/index.html` 一致）：

```html
<head>
  <script>/* 首屏前定主题，避免闪白 */</script>
  <script type="module" crossorigin src="/assets/index-*.js"></script>   <!-- 221 KB / gzip 76 KB -->
  <link rel="stylesheet" crossorigin href="/assets/index-*.css">          <!-- 13.9 KB / gzip 3.5 KB -->
</head>
<body>
  <div id="root"></div>                                                   <!-- React 挂载前是空的 -->
</body>
```

- **CSS 是 render-blocking**：CSS 到位前浏览器不绘制任何内容 → 这段时间是**纯白屏**。
- **JS 是 module（defer 语义）**：从 head 被预加载扫描器尽早下载，执行后 React 才挂载。
- 部署侧（`deploy/nginx.conf.example:171-183`）：`/assets/` 是 `immutable` 一年，`index.html` 是 `no-cache`；出口带宽 1 Mbps（≈122 KiB/s）。**首次访问要拉 79 KB 压缩产物 ≈ 0.7s 起**，慢网更久。这段时间目前完全空白。

### 2.3 物理上界（决定方案形态，先说清）

浏览器**没有 API** 能给出"这个正在下载的 module script 已经下了多少字节"。`PerformanceResourceTiming` 只有完成后的数据；自己 `fetch` 预取会与 `<script type="module">` 争抢同一份资源（首次访问双倍下载），并把加载串行化 —— 那是阻塞，与"性能为先"直接冲突。

所以首屏进度只能是 **真实里程碑 + 受约束缓动**（用户已选 B）。关键是把"缓动"约束成永不说谎：**任何时刻的数字都严格小于下一个尚未达成的真实里程碑**。

### 2.4 上一轮越界的改动（本次要清掉的部分）

| 文件 | 我加了什么 |
|---|---|
| `src/lib/loadProgress.ts` | 整份新增（进度采集器）→ 应删除 |
| `src/components/LoadingVeil.tsx` | `percent` / `handoffBg` props、`.veil__label`、`.veil__fill`、`.veil__pct`、`scaleX` |
| `src/components/ContentStage.tsx` | `LoadTracker` 接线、`percent` 状态、`handoffBg`、`frameRefs`、`totalTimers` |
| `src/styles/app.css` | `.veil__label` / `.veil__fill` / `.veil__pct` / `veil-sheen`；删掉了 `.veil__runner` / `veil-slide` / `.veil__words-inner` / `veil-roll` |
| `docs/02-layout.md` | §1.3 写成了"宿主加载页（真实百分比）" |

### 2.5 已经具备的条件

- 品牌图标唯一来源 `icon.svg`，`index.html` 里写 `<img src="./icon.svg">` 会被 Vite 改写成带 hash 的产物路径（现成的 `BRAND_ICON` 机制同源）。
- 主题在首帧前就已定：`index.html` 的内联脚本写 `data-theme`，所以 boot 层可以用 `html[data-theme="dark"]` 选择器**从第一帧就是正确主题**。
- 令牌双值齐全（`tokens.css:3-61` / `:63-90`），首屏只需要镜像 5 个（见 §4 B2）。
- Chrome 80 约束已有成文清单（`docs/05-chrome80.md`），本轮全部照办。

---

## 3. 涉及文件

| 路径 | 动作 |
|---|---|
| `index.html` | **改**：内联 boot 层（HTML + 内联 `<style>` + 内联 ES5 脚本，含进度引擎与兜底） |
| `src/main.tsx` | **改**：模块执行即上报 `module` 里程碑；React 渲染后上报 `commit`，双帧后 `paint` 并移交淡出 |
| `src/components/LoadingVeil.tsx` | **回滚**：恢复 `{ visible }` 单 props、摆动条、三词滚动字幕 |
| `src/components/ContentStage.tsx` | **回滚**：移除 tracker/percent/handoffBg；保留挂载即启动的总兜底 |
| `src/styles/app.css` | **回滚**：恢复 `.veil__runner` / `veil-slide` / `.veil__words-inner` / `veil-roll` 与 reduced-motion 规则；删掉 `.veil__label/.veil__fill/.veil__pct/veil-sheen`；新增 `.boot*` 样式（boot 层样式**只**在内联 style 里，`app.css` 不参与首屏） |
| `src/lib/loadProgress.ts` | **删除** |
| `scripts/check-boot-tokens.mjs` | **新增**：校验 index.html 内联令牌镜像与 `tokens.css` 一致，不一致即构建失败 |
| `package.json` | **改**：`build` 里串入 `node scripts/check-boot-tokens.mjs` |
| `docs/02-layout.md` | **改**：§1.3 换成「首屏加载页（boot）」；课件遮罩段落还原为摆动版描述 |
| `docs/plan-courseware-loading-progress.md` | **改**：顶部标注"已被本计划取代" |

---

## 4. 分步执行方案

### A · 课件遮罩回滚（保留视觉原样 + 两项健壮性修复）

**A1 结构与样式回滚**

- `LoadingVeil.tsx`：回到

  ```html
  <div class="veil veil--on" role="status" aria-label="正在加载课件">
    <span class="veil__mark"><img class="veil__logo" src="BRAND_ICON" alt=""></span>
    <span class="veil__track"><span class="veil__runner"></span></span>
    <span class="veil__words"><span class="veil__words-inner">
      <span>等待响应中</span><span>加载资源中</span><span>页面渲染中</span>
    </span></span>
  </div>
  ```

  最短停留 320ms / 淡出 200ms 时序不变。
- `app.css`：恢复 `.veil__runner`（30% 宽、`--accent`、`veil-slide 1.4s alternate`）、`@keyframes veil-slide`、`.veil__words-inner` + `@keyframes veil-roll`（2.4s 一轮）、reduced-motion 里把 `.veil__runner` 固定到中段；`.veil__mark` 的 `margin-bottom` 回 24px，去掉 `will-change`。
- `ContentStage.tsx`：删掉 `percent` / `handoffBg` / `frameRefs` / `trackers`；`<LoadingVeil visible={activeLoading} />`。

**A2 保留的两项（用户已选 B）**

1. **总兜底**：定时器在 iframe **挂载**时启动（不是 `onLoad` 里），到点用 `finish(tabId, forced=true)` 同时结束 `loaded && ready` 的等待 —— 否则 `load` 永不触发时遮罩永久停留。
2. **遮罩主题过渡**：`.veil { transition: background-color var(--dur-2) var(--ease) }`，切主题时不再整块硬跳色（揭示期被 `html.is-theme-snap` 掐掉属期望行为）。

*为什么保留这两项*：它们不改变加载页的视觉与行为，只消除"卡死"与"白→黑"两个已知故障 —— 正是用户在最初需求里点名要防的。

### B · 首屏加载页（核心）

#### B1 结构与样式（内联在 `index.html`）

```html
<body>
  <div id="boot" role="status" aria-label="正在加载交互式课件">
    <div class="boot__mark"><img class="boot__logo" src="./icon.svg" alt=""></div>
    <div class="boot__label">交互式课件</div>
    <div class="boot__track"><div class="boot__fill" id="boot-fill"></div></div>
    <div class="boot__words">加载中 · <span class="boot__pct" id="boot-pct">0%</span></div>
    <div class="boot__retry" id="boot-retry" hidden>加载超时 <button type="button" id="boot-reload">重新加载</button></div>
  </div>
  <div id="root"></div>
  ...
</body>
```

尺寸**与课件遮罩同一套比例**（用户要求的"布局一致"）：图标 88×88、条 280×4、标题 `--fs-lg` 16px/600、字幕 13px、间距用子项 `margin`（Chrome 80 没有 flex `gap`）。

底色决策：boot 层背景用 **`--bg-main` 的镜像值**（不是 `--bg-cat`）。理由：首屏没有"页面底色"可与之区分，用与即将露出的应用同色的底，淡出时**零接缝**；识别"正在加载"由图标 + 标题 + 进度条 + 字幕承担。

#### B2 令牌镜像与守卫

内联样式无法引用尚未下载的 `tokens.css`，所以必须镜像少量色值。只镜像**五**个：

| 令牌 | 白昼 | 夜间 | 用处 |
|---|---|---|---|
| `--bg-main` | `#ffffff` | `#181a1e` | boot 层底色 |
| `--text` | `#232019` | `#dedcd6` | 标题 |
| `--text-dim` | `#6e6a61` | `#8b8880` | 字幕 |
| `--hover` | `#e8e5dc` | `#2c2f36` | 进度条轨道 |
| `--accent` | `#2a6fbb` | `#7fb0e8` | 进度条填充 |

```css
:root { --boot-bg:#ffffff; --boot-text:#232019; --boot-dim:#6e6a61; --boot-track:#e8e5dc; --boot-accent:#2a6fbb; }
html[data-theme="dark"] { --boot-bg:#181a1e; --boot-text:#dedcd6; --boot-dim:#8b8880; --boot-track:#2c2f36; --boot-accent:#7fb0e8; }
```

新增 `scripts/check-boot-tokens.mjs`：从 `tokens.css` 解析这 5 个令牌的亮/暗值，逐个比对 `index.html` 里的 `--boot-*`；不一致直接非零退出。串进 `npm run build`（`tsc --noEmit && node scripts/check-boot-tokens.mjs && vite build && ...`）。

*为什么不直接用 `var(--bg-main, #fff)` 回退*：回退字面量同样是硬编码，而且 `var()` 在 tokens.css 到位前会落到回退值 —— 那正是"先白后黑"的来源。镜像 + 守卫是唯一能同时满足"首帧正确主题"与"颜色只有一份事实源"的做法；`theme-boot.js` 的 key 需要三处一致，已是同类既有约定。

#### B3 进度引擎（三条硬规则，专门用来掐掉"冲上 80 再卡住"）

**里程碑（全部是真实事件，只有它们能抬高 `target`）**

| 事件 | 检测方式 | 值 |
|---|---|---|
| boot 已显示 | 内联脚本执行 | 8 |
| 样式就绪 | 探针元素 `getComputedStyle(probe).getPropertyValue('--bg-cat')` 非空（令牌来自 `tokens.css`，能读到就说明样式表已生效） | 22 |
| 主模块开始执行 | `src/main.tsx` 顶部一行上报 | 58 |
| React 已提交 | `main.tsx` 里 render 之后（`flushSync` 不需要；用微任务 + 一次 `setTimeout(0)`） | 82 |
| 首帧已绘制 | 双 `requestAnimationFrame` + `setTimeout` 兜底 | 96 |
| 淡出开始 | 同一 tick | 100 |

**三条硬规则**

1. **不准有"分母为 0 就顶格"**：里程碑只由事件抬高，任何"没有可测对象"的情况一律视为"未达成"，绝不推算出大数字。上一轮的 `ratio = 1` 分支被物理删除。
2. **缓动严格封顶在下一个未达成里程碑之下**：`cap = nextMilestone - 1`。数字永远 < 下一个真实里程碑 → 结构上不可能虚报，也不可能"冲"到 80 再等。
3. **不静止**：每 160ms 一个 tick，`cur += max(剩余 × 0.08, 0.25)`。`0.08` 给出"先快后慢"，`0.25` 这个下限保证慢网时数字**一直在动**（约 1.5%/s），不会出现"停住"。

**追赶（让真实的里程碑跃迁不显突兀）**

```js
// 每个 tick（160ms）
if (cur < target) {
  cur = Math.min(target, cur + Math.max((target - cur) * 0.18, 1.2));  // 朝真实目标快追，1–2 个 tick 收敛
} else {
  cur = Math.min(cap, cur + Math.max((cap - cur) * 0.08, 0.25));      // 段内缓动，先快后慢
}
```

单调不减（`Math.max` 钳制）、整数化显示；`target` 只增不减。

**"加载完了必须到达 100%"**：`paint` 事件把 `target` 提到 100，追赶逻辑保证在 1–2 个 tick（≤320ms）内收敛到 100 再开始淡出 —— 100 一定出现在**真实首帧已绘制之后**，既不会提前，也不会到不了。

**不卡住的第二重保险**：进度条填充的前沿带一段合成层流光（`will-change: transform` 的 `boot-sheen`）。数字在极慢网络下逼近 `cap` 时会变慢，但流光始终在跑 —— 这是唯一不撒谎的 liveness 手段（流光只动，不推进长度）。

#### B4 交接与兜底

时间轴：

```
0ms         内联脚本执行 → boot 层已可见（8%），此时页面还没有任何内容
~几十 ms    样式就绪 → 22%
JS 下载中   数字按规则爬到 cap（<58%），前沿流光在跑
JS 执行     main.tsx 上报 module → target 58
React 提交  上报 commit → target 82
双帧后      paint → target 96；同时开始淡出（200ms）
淡出结束    100 → remove() boot 层，释放所有定时器
```

- **最短可见 260ms**：JS 命中缓存秒开时，boot 层不会"闪一下"；不足则等够再淡出。
- **失败/超时**：18s 未到 `paint` → 显示"加载超时 + 重新加载"按钮（`location.reload()`），不再无限转。
- **不阻塞**：内联脚本 ≤ 3 KB，同步执行但只做注册与一次 tick；`setInterval` 驱动（不用 rAF 推进可见性 —— 后台标签 rAF 会冻结）；`paint` 的双帧带 `setTimeout` 兜底。
- **降低动效**：`prefers-reduced-motion: reduce` 时关掉呼吸与流光，数字照常。
- **无障碍**：`role="status"`，百分比节点 `aria-hidden="true"`（避免每 1% 触发读屏播报）。

### C · 文档

- `docs/02-layout.md` §1.3：改写为「首屏加载页（boot）」—— 结构、尺寸、五色镜像、里程碑表、三条硬规则、交接时间轴；同时把课件遮罩的描述还原为摆动版。
- `docs/plan-courseware-loading-progress.md`：顶部加一行"已被 `plan-boot-loading-and-veil-restore.md` 取代，原因：对象搞错（做成了课件遮罩）"。

---

## 5. 验收方式

| # | 检查 | 方法 | 判据 |
|---|---|---|---|
| 1 | 类型与构建 | `npm run typecheck` + `npm run build` | 0 error；构建串上令牌守卫 |
| 2 | 令牌守卫有效（负向） | 故意把 `index.html` 里一个 `--boot-accent` 改错一位，跑 check | 脚本非零退出并指出具体令牌；改回后通过 |
| 3 | 数字单调且不虚报 | 采样 `#boot-pct` 文本序列（40ms 一次） | 非递减、全为整数、**任意时刻严格小于下一个里程碑**、相邻两次跃迁 ≤ 12 |
| 4 | 不卡住 | 测试钩子 `window.__boot.__tick(n)` 快进时间，观察长等待段 | 慢速段每秒至少 +1（`0.25` 下限生效），不出现连续 ≥1s 数字不变 |
| 5 | 到 100 | 正常加载过程采样 | 淡出前必为 100；boot 层最终从 DOM 移除（`#boot` 不存在） |
| 6 | 无白屏空窗 | 冷启动（禁用缓存）从 `navigationStart` 起每 40ms 截图/采样 body 背景 | 不存在"既无 boot 层也无内容"的帧 |
| 7 | 主题不白→黑 | 夜间模式下冷启动，采样 `#boot` 背景 | 第一帧即 `rgb(24,26,30)`；全程无白色帧 |
| 8 | 失败态 | `window.__boot.__forceTimeout()` | 出现"加载超时 + 重新加载"，不是无限转 |
| 9 | 课件遮罩已回滚 | 打开任一课件，量 `.veil__label` / `.veil__pct` / `.veil__fill` | 三者均不存在；`.veil__runner` 存在且 `animation` 为 `veil-slide` |
| 10 | 遮罩仍防卡死 | 静态代码核对 + 现有 CyberChef 路径 | 总兜底从挂载起算；`load` 不来也能撤 |
| 11 | Chrome 80 | 对新增内联脚本与 CSS 扫禁项：`gap:`、`inset:`、`:is(`、`aspect-ratio`、`backdrop-filter`、`??=`、`\|\|=`、`.at(`、箭头函数以外的现代语法 | 0 命中；内联脚本为 ES5 |

不做：不逐课件截图、不给缓动写单测、不做压测。

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| A1 | 「首屏 loading」= `index.html` 内的 boot 层，纯内联 HTML+CSS+ES5 | JS bundle 未到时只有内联资源能在首帧显示，这是物理下限 |
| A2 | boot 层底色用 `--bg-main` 镜像，而非 `--bg-cat` | 首屏没有"页面底色"要区分；同色底让 200ms 淡出零接缝，避免"白→黑" |
| A3 | 进度 = 真实里程碑 + 受约束缓动（用户已选 B） | JS 下载段不可观测是物理上界；缓动封顶在下一里程碑之下，结构上不可能虚报 |
| A4 | 缓动公式 `max(剩余×0.08, 0.25)`，追赶 `max(剩余×0.18, 1.2)` | 0.08 给"先快后慢"，0.25 给"不停住"，0.18/1.2 让真实跃迁不显突兀 |
| A5 | 最短可见 260ms | 防"闪一下"；代价是命中缓存时首屏多停最多 260ms，仅一次 |
| A6 | 令牌镜像 5 个 + 构建期守卫脚本 | 内联样式不能引用未加载的 CSS；镜像 + 一致性校验是"首帧正确主题"与"颜色单一事实源"的唯一交集 |
| A7 | 回滚保留总兜底与遮罩主题过渡（用户已选 B） | 两项都不改变视觉，只消除"卡死"与"白→黑" |
| A8 | 失败态用明确文案 + 重新加载，不用无限动画 | "完善"的最低要求是不骗人 |

---

## 7. 风险点与注意事项

| 风险 | 影响 | 应对 |
|---|---|---|
| 内联令牌与 `tokens.css` 漂移 | 改了令牌忘了改首屏 → 首屏配色错 | 构建期守卫脚本 + 文档写明这是第 4 处镜像（与 `theme-boot.js` 的 key 同类） |
| `<img src="./icon.svg">` 在 dev/prod 路径不同 | dev 能显示、prod 404 | 写相对路径交给 Vite 处理（与 `BRAND_ICON` 同一机制），验收时两种模式都看一次 |
| 双帧等待在后台标签被冻结 | 首帧信号不来 → boot 层久挂 | `setTimeout` 兜底 + 18s 超时失败态 |
| 缓动被误解为"假进度" | 信任损失 | 数值封顶在下一里程碑之下；文档明说这是"保守估计"，且 100 只在真实首帧后出现 |
| 首屏多 3 KB 内联 | 首屏传输 +3 KB（gzip 后 ~1 KB） | 可接受：省下的白屏等待远大于此 |
| Chrome 80 / Win7 | 内联脚本若用现代语法直接白屏 | 内联脚本 ES5；禁项扫描进验收（#11） |
| 回滚不彻底 | 残留 `percent` 接线导致遮罩显示 0% | 删除 `loadProgress.ts`；验收 #9 逐项量类名 |

---

## 8. 参考资料

- 我上一轮的错误实现（现为反面案例）：[`plan-courseware-loading-progress.md`](plan-courseware-loading-progress.md)
- 课件遮罩骨架原始设计：[`plan-loading-veil-and-tabbar.md`](plan-loading-veil-and-tabbar.md)、[`plan-loading-theme-fix.md`](plan-loading-theme-fix.md)
- 令牌表：[`01-tokens.md`](01-tokens.md)（`tokens.css:3-61` / `:63-90`）
- Chrome 80 禁用清单：[`05-chrome80.md`](05-chrome80.md)
- 宿主壳层规范（本次落点）：[`02-layout.md`](02-layout.md) §1.3
- 部署与缓存策略：`deploy/nginx.conf.example:171-183`
