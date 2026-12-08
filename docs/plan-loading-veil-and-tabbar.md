# 计划 · 加载层重做 + 标签栏自动跟随滚动

> 状态：待确认（规划模式产出，除本文件外未改动任何文件）
> 日期：2026-12-07
> 关联：[`docs/plan-perf-and-microanim.md`](plan-perf-and-microanim.md) §C2 的第一次实现

---

## 1. 任务摘要

三件事，一次交付：

| 编号 | 任务 | 目标 |
|---|---|---|
| **A** | 加载层换皮 | 把「转圈圈 + 细进度条 + 小字幕」换成 **icon.svg + 进度条 + 滚动字幕**；解决比例失衡、重心悬空、缺少品牌锚点三个观感问题 |
| **B** | 撤除时机 | 从「iframe `onLoad` 就撤」改成「**课件自报渲染完成**才撤」；带最短显示与超时兜底 |
| **C** | 标签栏跟随 | 激活标签跑到视口外时，标签栏自动横向滚动把它带进来（平滑） |

观感反馈来自用户原话：「一眼扫上去，感觉有一点丑」。

---

## 2. 现状分析

### 2.1 我把真正的加载层拍下来了（CDP 里绕了个弯）

`.veil` 的真实结构在 CyberChef（58.3 MB，加载最慢的课件）上触发了，测量值：

| 元素 | 实测尺寸 | 样式 |
|---|---|---|
| `.veil` | 1216×632（铺满舞台） | `background: --bg-main`（纯白，与页面同色） |
| `.veil__icon` | **34×34** | 灰轨道 + 蓝色 1/4 弧，`animation: spin 1.1s` |
| `.veil__track` | **220×4** | `--border` 灰条 |
| `.veil__runner` | 84 宽 | `--accent` 实心块，左右摆动 |
| `.veil__word` | **62×20** | 12.5px，`--text-dim`，800ms 换词 |

**「丑」的三个具体原因**（对着截图逐项判断，不是感觉）：

1. **比例失衡**：图标 34px、进度条 220px，长度差 6.5 倍。两者在视觉上无法组织成一个单元，像三个互不相干的小零件散落在 1216×632 的空白里。
2. **重心悬空**：内容总高只有 90px（34+18+4+14+20），居中后上下各留 270px 空白。没有任何"块"的边界，眼睛不知道该看哪。
3. **缺少品牌锚点**：环 + 条 + 字是任意一个加载器都有的通用形状。用户的诉求很直接——**用 `icon.svg`**，让「正在加载什么」这件事有主体。

另外还有两个实现问题（不是观感，是会出错）：

- **双 `requestAnimationFrame` 依赖**：`.veil` 的可见性靠 `opacity` 过渡，起点靠两帧 rAF 提交。在 CDP、后台标签页、低端机上 rAF 可能不推进 → 遮罩停在 `opacity: 0`，**加载中用户看到的是白屏**。这次排查时实测复现了（`veilClass = "veil"`，没有 `--on`，`getComputedStyle` 恒为 0）。
- **撤除时机太早**：现在 `iframe.onload` 一到就撤。`load` 只代表「文档与子资源下载完」，此时课件脚本可能刚执行、首帧还没画出来。慢机器上就是「遮罩没了、内容还是白的」。用户提的正是这一点。

### 2.2 标签栏现状

`src/components/TabBar.tsx` 是纯展示组件：没有 ref，没有滚动逻辑。`.tabbar` 是 `overflow-x: auto`，标签一多就溢出，但**激活项从不自动滚进视口**——从侧栏打开第 8 个课件后，激活标签很可能在右边框外，用户看不到自己刚打开的是哪个。

### 2.3 已经具备的条件

- `resources/_shared/courseware-kit.js` 是 59 个课件全量引用的共享脚本，`boot()`（`DOMContentLoaded` 后）是所有课件唯一的统一入口 → **加一处上报，全部课件生效**。
- `resources/01-computer-basics/hardware/index.html` 确实引用了 kit，但它的 3D 模型是异步加载且页面自带 `#model-status` 提示，所以 kit 的 ready 对它够用，不必改课件私有 JS。
- `icon.svg` 是 1024×1024 正方形（27 KB），可直接 `<img>` 用；已通过 `BRAND_ICON` 暴露给 React。
- 宿主已有 `window.postMessage` 通道（主题、章节定位），加一种消息类型不需要新协议。

---

## 3. 涉及文件

| 路径 | 动作 |
|---|---|
| `src/components/LoadingVeil.tsx` | 重写：去 rAF、去 JS 定时器换词，改纯 CSS 滚动 |
| `src/components/ContentStage.tsx` | 加 `ready` 状态与 `message` 监听；撤除条件改为 `loaded && ready`；加超时兜底 |
| `src/components/TabBar.tsx` | 加 `barRef` / `tabRef`，`activeId` 变化时横向滚动跟随 |
| `src/styles/app.css` | `.veil*` 全套重写（图标容器 / 进度条 / 滚动窗口 / 入场动画） |
| `resources/_shared/courseware-kit.js` | `boot()` 末尾加 `postMessage({type:'goodstudy-ready'})` |
| `docs/03-components.md` | 若其中登记过加载组件，同步更新（当前未登记，只需补一行说明） |
| `docs/plan-perf-and-microanim.md` | §C2 标注「已被本计划取代」 |

---

## 4. 分步执行方案

### A · 加载层换皮

**A1 结构与尺寸**（新 DOM）

```html
<div class="veil veil--on" role="status" aria-live="polite">
  <span class="veil__mark">                       <!-- 56×56 纯图标，无衬底 -->
    <img class="veil__logo" src="icon.svg" alt="" aria-hidden="true">
  </span>
  <span class="veil__track"><span class="veil__runner"></span></span>    <!-- 280×4 -->
  <span class="veil__words">                      <!-- 20px 高滚动窗口 -->
    <span class="veil__words-inner">
      <span>等待响应中</span><span>加载资源中</span><span>页面渲染中</span>
    </span>
  </span>
</div>
```

间距一律用子项 `margin`（Chrome 80 没有 flex `gap`）：图标下 28px、进度条下 16px。

> **已定（2026-12-07 用户选 B）**：图标 **56×56 纯悬浮，不加圆底衬底**。图标保持原彩、不做滤镜，靠 56px 尺寸与呼吸动效立住。

*为什么不再用圆底*：B 方案里 logo 自带深蓝底 + 白色书本图形，本身就是一块有色实体；再垫一层 `--accent-soft` 圆底会变成“蓝色套蓝色”，反而糊。去掉衬底后，56px 的 logo 与 280px 进度条的尺寸比是 1:5，仍在能组织成一个单元的区间内（原方案 34:220 是 1:6.5，而且顶部是一个空心循环，重心是空的）。

**A2 icon.svg 的动效**（不旋转）

```css
.veil__mark {
  display: block;
  width: 56px; height: 56px;
  margin-bottom: 28px;
  transform-origin: center;
  animation: veil-breathe 2.4s var(--ease) infinite alternate;
}
.veil__logo { display: block; width: 56px; height: 56px; object-fit: contain; }
@keyframes veil-breathe {
  from { transform: scale(1); }
  to   { transform: scale(1.045); }
}
```

*为什么是呼吸而不是旋转*：用户明确否掉「转圈圈」。呼吸只动 `transform: scale`，走合成层，60 fps 无重绘；旋转一个方形 logo 反而会让书本/齿轮的朝向乱跳。

**A3 进度条**（保留微软式左右摆动，加宽加粗）

```css
.veil__track {
  width: 280px; height: 4px; border-radius: 2px;
  background-color: var(--hover); overflow: hidden;
  margin-top: 28px;
}
.veil__runner {
  width: 30%; height: 100%; border-radius: 2px;
  background-color: var(--accent);
  animation: veil-slide 1.4s var(--ease) infinite alternate;
}
@keyframes veil-slide {
  from { transform: translateX(-100%); }
  to   { transform: translateX(233%); }   /* 100/30*100 - 100 */
}
```

*为什么轨道用 `--hover` 而不是 `--border`*：`--border` 在白底上偏灰硬，`--hover` 更接近"地面"，蓝色滑块对比更干净。

**A4 滚动字幕改成真滚动（纯 CSS，零 JS）**

```css
.veil__words { height: 20px; overflow: hidden; margin-top: 16px; }
.veil__words-inner {
  display: block;
  animation: veil-roll 2.4s var(--ease) infinite;
}
.veil__words-inner > span {
  display: block; height: 20px; line-height: 20px;
  font-size: 13px; letter-spacing: 0.02em; color: var(--text-dim);
  white-space: nowrap;
}
@keyframes veil-roll {
  0%, 26%   { transform: translateY(0); }
  33%, 59%  { transform: translateY(-20px); }
  66%, 92%  { transform: translateY(-40px); }
  100%      { transform: translateY(0); }
}
```

三行文字垂直排列，窗口只露一行，每 2.4 秒滚一轮（每词约 0.8 秒停留）。**没有 `setInterval`、没有 `useState`**，也就不依赖 JS 帧调度。

*为什么改*：现在是一次换一个 `key` 的替换式，旧词直接消失；用户要的是"滚动字幕"，垂直滚上去才成立，而且纯 CSS 版本在低端机上也不会因为定时器堆积而抖。

**A5 遮罩底色与入场**

```css
.veil {
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  z-index: 6;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding-bottom: 6vh;                 /* 视觉重心略上移 */
  background-color: var(--bg-cat);      /* 与页面 --bg-main 拉开一档 */
  pointer-events: none;
  opacity: 0;
}
.veil--on { animation: veil-in var(--dur-2) var(--ease-out) both; }
@keyframes veil-in {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
}
```

*关键改动*：可见性从 `transition: opacity` + rAF 起点，改成 **`animation ... both`**——动画一挂上就自动从 0 开始，不需要"提交起点"，也就不会在 rAF 不推进的环境里停在透明。这一条同时修掉了「加载中白屏」的隐患。

夜间：遮罩底 `--bg-cat` 是 `#24272d`，`icon.svg` 是原彩 logo（蓝底白书），对比度自然成立，不需要额外取色。

### B · 撤除时机（等课件自己说"我好了"）

**B1 kit 侧上报**（`resources/_shared/courseware-kit.js`）

```js
function reportReady() {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'goodstudy-ready' }, '*');
    }
  } catch (e) { /* 跨域忽略 */ }
}

function boot() {
  KitTheme.init();
  initFolds(); initTabs(); initFlips(); initQuizzes(); initDnd();
  Lightbox.init(); KitNav.init(); KitSpy.init();
  renderIcons();
  reportReady();          // ← 新增：图标都渲染完，才算这一页立住了
}
```

**B2 宿主侧判定**（`ContentStage.tsx`）

```ts
// 三态：loaded（iframe onLoad）、ready（课件自报）、forced（超时兜底）
const activeLoading = !!activeTab && !activeTab.isHome && !(loaded[id] && ready[id]);
```

- `message` 监听用 `event.source` 反查 `iframe[data-tab-id]`（与 App.tsx 现有的章节上报同一套手法）
- 收到 `goodstudy-ready` → `ready[id] = true`
- `loaded[id]` 置真时启动 **3 s** 定时器，到点无条件 `ready[id] = true`（兜底：某个课件没发消息、或加载失败，不能让遮罩卡死）
- iframe 被 LRU 卸载时，`ready` 与 `loaded` 一起清空（现有逻辑已清 `loaded`）

*为什么两个条件都要*：只等 ready 会漏掉「kit 没加载成功」的页面；只等 load 就是现在的毛病。两个都满足 = 文档到位 **且** 脚本跑完 **且** 图标画好。

**B3 不做的两件事**

- 不给 `hardware` 的 3D 模型加额外 ready：页面自己有 `#model-status`（"模型加载中"），遮罩提前撤是合理的，硬等会让用户盯着遮罩 10 秒。
- 不做最短显示时长：`veil` 本来就有 120 ms 延迟挂载，快速加载的页面根本不会出现；再加最短时长会让"秒开"变慢。

### C · 标签栏自动跟随

```tsx
// TabBar.tsx
const barRef = useRef<HTMLDivElement | null>(null);
const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});

useEffect(() => {
  const bar = barRef.current;
  const tab = tabRefs.current[props.activeId];
  if (!bar || !tab) return;
  const PAD = 12;
  const left = tab.offsetLeft - PAD;
  const right = tab.offsetLeft + tab.offsetWidth + PAD;
  const viewLeft = bar.scrollLeft;
  const viewRight = viewLeft + bar.clientWidth;
  if (left < viewLeft) bar.scrollTo({ left: left, behavior: 'smooth' });
  else if (right > viewRight) bar.scrollTo({ left: right - bar.clientWidth, behavior: 'smooth' });
}, [props.activeId, props.collapsed, props.tabs.length]);
```

- 依赖 `collapsed`：侧栏收起/展开会改变标签栏宽度，需要重新判断
- 依赖 `tabs.length`：新开标签后要把它带进来
- 用 `offsetLeft`（相对 `.tabbar`）而不是 `getBoundingClientRect`，不受页面滚动影响
- `behavior: 'smooth'` 是 Chrome 61+ 的 `scrollTo` 选项，Chrome 80 可用
- 只滚到自己露出 + 12px 边距为止，不做"居中"，避免短列表也乱滚

---

## 5. 验收方式

| # | 检查 | 方法 | 通过判据 |
|---|---|---|---|
| 1 | 类型与构建 | `npm run typecheck` + `npm run build` | 0 error |
| 2 | 加载层观感 | 打开 CyberChef（58 MB），截图 | 图标 56×56、进度条 280×4、字幕单行滚动；三者构成一个垂直单元，不散 |
| 3 | 撤除时机 | 打开任意课件，读 `iframe.contentWindow.document.readyState` 与 `.veil` 生命周期 | `.veil` 消失时 `readyState` 已是 `complete`，且图标已渲染（`[data-lucide]` 都有 svg 子节点） |
| 4 | 白屏不回归 | 在 CDP 下打开慢课件 | `.veil` 的 `opacity` 计算值为 1（不再依赖 rAF） |
| 5 | 兜底有效 | 临时把某课件 kit 的 `reportReady` 注释掉 | 3 秒后遮罩自动撤，不卡死 |
| 6 | 标签跟随 | 连续打开 8 个课件 | 每次新开，激活标签都完整落在标签栏可视范围内；侧栏收起/展开后仍成立 |
| 7 | Chrome 80 | 禁用 API/CSS 扫描 | 0 命中（动画只用 `transform` / `opacity`；无 flex `gap`） |

不做：不逐课件截图、不做回归、不给动效写单测。

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 加载图标用 `icon.svg` 且**不旋转** | 用户明确否掉转圈圈；方形 logo 旋转会让图形朝向乱跳 |
| 2 | 图标 **56px 纯悬浮**，不加圆底衬底 | 用户选 B：最轻盈；尺寸从 34 提到 56，配上 280px 进度条已能构成一个单元 |
| 3 | 可见性改 CSS `animation` 而不是 `transition` | `transition` 需要"提交起点"，在 rAF 不推进的环境里会永远停在 transparent（本次已实测复现） |
| 4 | 字幕改纯 CSS 垂直滚动、去掉 JS 定时器 | 用户要"滚动"；去掉定时器后不依赖帧调度，低端机不会因 setInterval 堆积抖动 |
| 5 | 遮罩底色用 `--bg-cat` 而不是 `--bg-main` | 纯白遮罩与页面同色，看不出"正在加载"；`--bg-cat` 只差一档，不刺眼但能分层 |
| 6 | 撤除条件 = `loaded && ready`，外加 3 s 兜底 | 只等 load 会露出白屏；只等 ready 会漏掉 kit 未执行成功的页面 |
| 7 | 不给 hardware 的 3D 加额外 ready | 页面自带"模型加载中"状态，硬等会让遮罩停留 10 秒以上 |
| 8 | 标签滚动用 `offsetLeft` + `scrollTo`，不用 `scrollIntoView` | `scrollIntoView` 会连带滚动祖先容器（侧栏），在嵌套布局里不可控 |
| 9 | 标签滚动只保证"露出"，不居中 | 课堂场景标签少，居中会让列表频繁跳动 |

**已定（2026-12-07）**：图标选 **B（纯图标悬浮）**；撑除标准为「页面就绪即撑，最多 3 秒」（不等 3D 模型与大图的异步加载）。

---

## 7. 风险点

| 风险 | 影响 | 缓解 |
|---|---|---|
| 改 `courseware-kit.js` 影响全部 59 个课件 | 一旦 ready 消息发错，遮罩可能提前或延后撤 | 消息只增加不改动既有逻辑；3 s 兜底保证任何情况下都能撤 |
| 宿主 `message` 监听新增分支 | 与现有 `goodstudy-theme` / `goodstudy-chapter` 并存 | 用 `data.type` 精确分发，互不干扰；`event.source` 反查 tabId 与现有做法一致 |
| 纯 CSS 滚动在 `prefers-reduced-motion` 下停止 | 字幕不动，只剩固定文字 | 现有 `app.css` 的兜底会把 animation 时长压到 0.01ms；需保证 3 个词垂直排列时窗口仍显示第一行（不会被压帧打乱） |
| 标签栏 `scrollTo` 在极短列表下抖动 | 视觉轻微跳动 | 只在「超出视口」时才滚，边距 12px 吸收抖动 |
| 56px 悬浮图标在夜间 | 图标自身深蓝底可能沉进 `--bg-cat` | logo 自带白色图形；若不够只把尺寸提到 60px，不重做图形 |

---

## 8. 参考资料

**项目内**
- 第一次实现：[`docs/plan-perf-and-microanim.md`](plan-perf-and-microanim.md) §5 C2、§11.2
- 动效令牌与纪律：[`docs/01-tokens.md`](01-tokens.md) §9
- Chrome 80 禁令：[`docs/05-chrome80.md`](05-chrome80.md)
- 现有消息通道：`src/App.tsx` L54-79（theme / chapter 两类）、`resources/_shared/courseware-kit.js`（`KitTheme` / `KitSpy`）

**关键源码位置**
- 加载层：`src/components/LoadingVeil.tsx`（全文 90 行）
- 撤除判定：`src/components/ContentStage.tsx` L118-121（`activeLoading`）
- 标签栏：`src/components/TabBar.tsx`（58 行，无 ref）
- 加载层样式：`src/styles/app.css` L646-760（`.veil*` 全套）
- kit 启动：`resources/_shared/courseware-kit.js` `function boot()`
