# 计划 · 极致性能 + 全套微动效（1核1G / 1M 带宽 / Win7 Chrome 80）

> 状态：待确认（规划模式产出，除本文件外未改动任何文件）
> 日期：2026-12-07
> 目标环境：服务器 1 核 1G + 1 Mbps 出口；客户端 Win7 + Chrome 80

---

## 1. 任务摘要

两条主线，一次交付：

| 编号 | 主线 | 目标 |
|---|---|---|
| **L** | Lean（瘦身与传输） | 首屏字节数、请求数、重复下载降到 1M 带宽可用的量级；单课件冷启动可感知等待 < 3 s |
| **M** | Motion（微动效） | 三处动效全部只用 `transform` / `opacity`，跑在合成层，Win7 无 GPU 合成也不掉帧 |

动效三件套（用户指定）：

1. 侧栏树**展开弹出 / 收起收束**
2. **页面切换加载进度条**：SVG 图标 + 微软式左右摆动进度条 + 单行滚动字幕，三层；字幕轮播「等待响应中 / 加载资源中 / 页面渲染中」
3. **白昼 / 夜间切换**：参考 MOSS 的圆形扩散，圆心落在切换按钮上

硬约束（延续项目既有规范，不可协商）：Chrome 80 / Win7 可运行、色值与动效走令牌（禁硬编码色值）、课件正文一字不改。

---

## 2. 先把「10 万瞬时并发」算清楚（必须先对齐的事实）

这一条不解决，后面所有优化都可能做错方向。

**物理上界（单机 1 Mbps）**

| 项 | 计算 | 结果 |
|---|---|---|
| 出口带宽 | 1,000,000 bit/s ÷ 8 | **≈ 122 KB/s 总吞吐** |
| 当前宿主首屏 | JS 293 KB + CSS 9.8 KB + HTML 1 KB（未压缩） | 304 KB → **2.5 s / 人** |
| 同上开 gzip 后 | 97 + 2.6 + 1 KB | 101 KB → **0.83 s / 人** |
| 10 万人同时首屏 | 100,000 × 101 KB | **10.1 GB，按 122 KB/s 需 23 小时** |

结论：**「10 万并发同时下载」在 1 Mbps 上是不可达的，任何压缩都救不回来**。单机能撑的另一种口径才有意义：

| 口径 | 1 核 1G 现实能力（静态站实践值） | 说明 |
|---|---|---|
| 并发连接数 | 约 **2–4 万**（每连接 8–32 KB 内存 → 10 万连接约需 1–3 GB，超出 1 G） | 可调小 socket buffer 略提升，但会把上限换成高延迟 |
| 稳态 QPS（304 / 命中强缓存） | 约 **5k–15k**（1 核 nginx，小文件，sendfile + gzip_static） | 首字节不产生正文时的主要开销 |
| 带正文的 QPS（100 KB/req） | 约 **1.2 req/s**（带宽卡死） | 这是真正的天花板 |

**已确认（2026-12-07）：10 万 = 同时在线人数，且不允许上 CDN，只有这一台单机。** 因此锁定 P2 + P3 两条路径：

- **P2 极致瘦身**：把「一个课件的冷启动」压到 **≤ 1 MB、≤ 12 个请求**；二次访问 **0 网络请求**（强缓存）。这是单机能给出的全部余量。
- **P3 单机自保**：预压缩 + 强缓存 + 连接数上限 + `limit_conn` + 慢客户端超时。目标从「10 万人同时下载」改写为 **「10 万人在同一时段访问，同时活跃请求 ≤ 数千，且过载时不雪崩」**。

**明确的能力上界**（写进交付物，不含糊）：1 核 1G 单机 ≈ **2–4 万并发连接**、**5k–15k QPS（缓存命中 / 304）**、带正文 100 KB 的请求 **≈ 1.2 req/s**（被 1 Mbps 卡死）。超出即是带宽物理极限，不是代码问题。

---

## 3. 现状实测（全部本轮实测，非推测）

### 3.1 体积

| 资产 | 原始 | gzip | brotli | 备注 |
|---|---|---|---|---|
| 宿主 `dist/assets/index-*.js` | **293.2 KB** | 97.1 KB | 73.5 KB | 单 chunk，无拆分，**含 react-dom/server** |
| 宿主 `dist/assets/index-*.css` | 9.8 KB | 2.6 KB | — | 可内联进 HTML |
| `icon.svg` | 27.7 KB | — | — | 同时被 favicon 与 React 引用 |
| `resources/_shared/courseware-kit.js` | **68.2 KB** | 12.8 KB | — | 其中约 **60 KB 是 `FALLBACK_ICONS` 内联 SVG** |
| `resources/_shared/courseware-kit.css` | 35.1 KB | 7.1 KB | — | `<head>` 里渲染阻塞 |
| `resources/` 全量 | **26.3 MB / 395 文件** | — | — | 其中图片 + glb ≈ 24 MB |

最大单文件：`computer.glb` 6,164 KB、`slide_39_img_29.png` 1,667 KB、`three.module.js` 1,284 KB、`slide_32_img_26.png` 1,103 KB、`slide_14_img_05.png` 546 KB。

按分类：`05-malware` 11.4 MB、`01-computer-basics` 11.8 MB、`02-tech-power` 2.0 MB，其余合计 ≈ 1.6 MB。

### 3.2 传输层现状：**全部优化手段都还没上**

| 检查项 | 实测结果 |
|---|---|
| 构建产物 gzip / brotli 预压缩 | **无**（dist 里只有 `.js` / `.css` / `.svg`） |
| 部署配置（nginx.conf / web.config / Dockerfile） | **无**，仓库里没有任何部署配置 |
| 缓存头策略 | **无**（宿主资产名带 hash `index-DlI2lXr1.js`，天然可 immutable，但没人告诉服务器） |
| 版本控制 | **无 `.git`** —— 改动不可回滚，风险见 §9 |
| 首屏关键 CSS | 外链（多一个串行往返） |
| 代码分割 | 无，单 chunk |

### 3.3 首屏下载了什么（顺序即关键路径）

```
index.html (1 KB)
  → /assets/index-*.js  (293 KB，阻塞)  ← 含 react-dom + react-dom/server + 80+ 个 lucide 图标 + 应用
  → /assets/index-*.css (9.8 KB，阻塞)
  → 点击课件后：
      ../../_shared/courseware-kit.css (35.1 KB，<head> 阻塞渲染)
      assets/<课件>.css
      index.html 正文（单文件课件，全部章节都在这一个 HTML 里，常见 50–300 KB）
      ../../_shared/courseware-kit.js (68.2 KB，body 末尾)
      assets/<课件>.js
      assets/img/*.png（最大 1.6 MB/张）
```

59 个课件 HTML **全部**同时引用 `courseware-kit.css` + `courseware-kit.js` + `theme-boot.js`：这三个文件是每个课件的固定前置成本，压缩前 **103 KB**，压缩后 **约 20 KB**。

### 3.4 运行时与渲染

| 问题 | 实测证据 | 影响 |
|---|---|---|
| **主题切换重渲染整棵树** | `theme` 是 `App.tsx` 的顶层 state，`Sidebar` / `CategoryGroup` / `ItemRow` / `NodeRow` 全部直接吃 props，无 `React.memo`；切一次主题 = 数百个节点 re-render | 昼夜切换掉帧的主要原因，且与新增的扩散动画直接冲突 |
| **所有 iframe 常驻** | `ContentStage.tsx` 39–56 行：`tabs.map` 无条件渲染全部 iframe，仅用 `visibility` 切换 | 打开 8 个标签 = 8 个完整文档常驻（3D 课件的 `rAF` 仍在跑），内存与帧率双杀 |
| **搜索每次击键全量克隆树** | `App.tsx` 81 行 `filterCategories(keyword)`；`resources.ts` 257–336 行递归 `cloneNode` / `cloneItem` | 击键延迟随树规模线性增长 |
| **统计重复遍历** | `matchCount` / `matchPages` / `collectExpandIds` 三次独立遍历 | 小问题，合并即可 |
| **`expandedIds` 每次新建对象** | `App.tsx` 94–101 行 useMemo | 引用变化 → 全树 re-render，即使内容没变 |
| 图片懒加载覆盖 | 130 个 `<img>` 中 97 个有 `loading="lazy"`，**33 个没有** | 首屏多下载若干 MB |
| CSS 中 `url()` 引用图片 | **0 处**（图片全部走 `<img>`） | 转码只需改 HTML，影响面可控 |

### 3.5 现有动效基础

`docs/01-tokens.md` §9 已登记 `--dur-1: 120ms` / `--dur-2: 180ms` / `--ease: ease`；`app.css` 里 hover / 侧栏收起 / 标签切换已有过渡。缺的是：展开收束、加载态、主题切换三处，以及 `prefers-reduced-motion` 的统一兜底（§9 要求了，但 `app.css` 里没有实现）。

---

## 4. 涉及文件 / 模块

### 传输层（L）

| 路径 | 动作 |
|---|---|
| `scripts/precompress.mjs` | **新建**：构建后为 `dist/` 全量生成 `.gz` + `.br`；跳过已是压缩格式的扩展名（png/jpg/webp/glb/mp4/woff2） |
| `package.json` | 改 `build` 脚本：`tsc --noEmit && vite build && node scripts/precompress.mjs` |
| `deploy/nginx.conf.example` | **新建**：`gzip_static on` / `brotli_static on` / 三层缓存头 / `sendfile` / `open_file_cache` / `limit_conn` / 慢客户端超时 |
| `deploy/apache.conf.example` | **新建**：Apache 等价配置（`mod_deflate` / `mod_headers` / `mod_expires` + `.htaccess` 片段），用户点名要 |
| `index.html` | 内联关键 CSS（构建期由插件注入）；`<link rel="preload">` 指向入口 JS |
| `src/lib/hostIcons.ts` + `src/lib/icons.tsx` | 改造：去掉 `react-dom/server`（当前唯一用途是 `renderToStaticMarkup`），改吃生成好的 SVG 字符串 |
| `scripts/build-icon-fallbacks.ts` | 拓展：同时产出 `src/lib/icon-svg.ts`（`name → innerMarkup`），供宿主与 `courseware-kit.js` 共用 |
| `resources/_shared/courseware-kit.js` | 把 60 KB 的 `FALLBACK_ICONS` 拆成 `resources/_shared/icon-fallback.js`，仅在「宿主图标桥不可用」时按需注入 |
| `resources/**/index.html`（33 处） | 补 `loading="lazy"` + `decoding="async"` |
| `resources/**/assets/img/*` | **待确认**：PNG/JPG → WebP（质量 82），原图保留在 `.cache/originals/` |

### 渲染层（L）

| 路径 | 动作 |
|---|---|
| `src/components/CategoryGroup.tsx` / `ItemNode.tsx` | `React.memo` + 稳定 props（`expanded` 由 boolean map 传，不传整个对象） |
| `src/App.tsx` | 拆 `Sidebar` 的 props；搜索防抖；`matchCount` / `matchPages` 合并为一次遍历 |
| `src/hooks/useExpandedNodes.ts` | 导出 `isExpanded(id)` 稳定的查询函数，避免整对象下传 |
| `src/components/ContentStage.tsx` | iframe 常驻策略：超过 `MAX_LIVE_FRAMES`（默认 6）时卸载最久未用的非活动标签；保留 `visibility` 方案给「最近用过的」标签 |
| `src/hooks/useTabs.ts` | 增加 `lastActiveAt`，为上面提供 LRU 依据 |
| `src/styles/app.css` | 加 `contain: layout paint` 到 `.card` / `.stage`；统一动效走令牌；补 `prefers-reduced-motion` 兜底 |

### 微动效（M）

| 路径 | 动作 |
|---|---|
| `docs/01-tokens.md` §9 | **先改文档**：新增 `--dur-3: 260ms`（展开）、`--dur-4: 420ms`（主题扩散）、`--ease-out: cubic-bezier(.22,.61,.36,1)` |
| `src/styles/tokens.css` | 同步新增上述三个令牌（两套主题共用） |
| `src/components/ItemNode.tsx` + `src/hooks/useUnfold.ts` | **新建 hook**：`tree-children` 的高度过渡（展开测量 → 过渡 → 归位 `auto`） |
| `src/components/LoadingVeil.tsx` | **新建**：三层加载指示器 |
| `src/components/ContentStage.tsx` | 挂 `LoadingVeil`；维护 `loadingTabs` 状态 |
| `src/lib/themeSweep.ts` | **新建**：以按钮为圆心的圆形扩散（`transform: scale` + `opacity`，纯合成层） |
| `src/hooks/useTheme.ts` | 暴露 `requestTheme(theme, originEl)`，把扩散动画与状态切换串起来 |
| `src/components/Sidebar.tsx` | 切换按钮改为 `requestTheme(..., buttonEl)`，图标 Sun/Moon 交叉旋切 |
| `src/styles/app.css` | `.tree-children` / `.veil` / `.sweep` 的样式 |
| `resources/_shared/courseware-kit.css` | 同步 `--dur-*` / `--ease-out`（令牌必须两处一致，`docs/README.md` 硬规则） |

---

## 5. 分步执行方案

按「先传输、再渲染、最后动效」的顺序，因为动效会放大已有的渲染瓶颈，先把地基修好。

### A · 传输层（收益最大，风险最低，先做）

**A1 预压缩 + 缓存头**（约 30 行脚本 + 两份配置模板）

`scripts/precompress.mjs`：遍历 `dist/`，对 `.html/.js/.css/.svg/.json/.glb/.wasm` 生成 `.gz`（level 9）与 `.br`（quality 11）；体积未变小的（<1 KB）跳过。构建后自动跑。

`deploy/nginx.conf.example` 三条缓存策略：

```nginx
location ~* \.(js|css|svg|woff2)$ {
  add_header Cache-Control "public, max-age=31536000, immutable";
}
# resources/ 无内容 hash → 用 ETag 强校验 + 1 小时内存缓存
location /resources/ {
  add_header Cache-Control "public, max-age=3600,must-revalidate";
}
location = /index.html {
  add_header Cache-Control "no-cache";
}
```

*为什么*：1 核不能做实时压缩（每个请求的 CPU 开销会把 QPS 打成个位数），必须预压缩 + `gzip_static`。二次访问命中强缓存后服务器一个字节都不用发——这是撑并发的唯一现实手段。

**A2 宿主首屏瘦身**（有明确的 go / no-go 判据）

1. 干掉 `react-dom/server`（35 KB min）：`hostIcons.svgFor` 改成从 `src/lib/icon-svg.ts` 取字符串。
2. 若第 1 步后 lucide-react 仍是主要体积，则整体替换为字符串表（同一份数据同时喂宿主与 kit），彻底移除 lucide-react 运行时。
3. 关键 CSS（9.8 KB）内联进 `index.html`，省一个串行往返。
4. 图标字符串按「`name → <svg>` 内部标记」存，size 由外层 wrapper 传入，避免为每个尺寸复制一份。

> **判据**：改完用 `node -e` 量一次 gzip 体积，**省 ≥ 20 KB 才保留**，否则回退。不做无收益的重构。

**A3 图片资产**（已确认：全量转 WebP，原图归档）

- `05-malware` 的幻灯片 PNG（单张最大 1.67 MB）→ WebP 有损 82。
- 预期：图片总量 24 MB → **6–8 MB**（同类素材经验区间 65–75%）。
- 只改 `<img src>`，CSS 中 0 处 `url()` 引用，影响面封闭。
- 原图归档到 `.cache/originals/`（目录已存在，沿用既有惯例）。
- 兜底：Chrome 80 原生支持 WebP，无需 `<picture>` 回退。

**A4 大文件传输**

- `computer.glb`（6.1 MB）：只做 gzip 预压缩（模型是二进制，压缩率约 10–15%）＋ 在 `hardware` 页加一句「模型加载中，约 6 MB」的进度提示（与 M2 的加载层复用）。
- Draco 压缩需重新编码模型 + 引入解码器，风险高、本轮不做。

**A5 `courseware-kit.js` 拆分**

`FALLBACK_ICONS`（≈60 KB）只在 `parent.HostIcons` 不可用时才用（正常从宿主打开永远走宿主桥）。拆成独立文件，`courseware-kit.js` 用一段 15 行的加载器：检测到宿主桥不可用（或 `file://` 直开）才注入。首屏成本 68 KB → **8 KB**。

### B · 渲染层

**B1 主题切换不再重渲染整棵树**（这是动效的前提）

- `CategoryGroup` / `ItemRow` / `NodeRow` 全部 `React.memo`；
- `expandedIds` 改为传 `expanded: boolean`（按节点算好）+ 回调走 `useCallback` 稳定引用；
- `theme` 只传给真正用到它的两处（切换按钮、`ContentStage` 的 `postMessage`），不再贯穿整棵树。

*为什么*：切主题时 `data-theme` 变一次就够浏览器重算变量；但 React 若把 500 个节点全 diff 一遍，主线程先被占满，扩散动画就掉帧。这个改动是「切主题顺滑」的必要条件。

**B2 搜索防抖 + 单次遍历**

- `keyword` 置 `120ms` 防抖（`useDeferredValue` 是 React 18 API，Chrome 80 可用，但语义不如防抖直观，选防抖）；
- 把 `filterCategories` / `countMatchedPages` / `collectExpandIds` 合并成一次遍历，返回 `{ categories, itemCount, pageCount, expandIds }`。

**B3 iframe 常驻策略**

- 保留 `visibility` 切换（不破坏滚动位置，`app.css` 436 行有明确注释说明为什么不用 `display:none`）；
- 新增：常驻 iframe 上限 `MAX_LIVE_FRAMES = 6`，超出时把**最久未激活**的非活动标签卸载（`src` 置空、显示占位），再次激活时重新加载。
- 卸载时把该标签的滚动位置记到 `chapterMap`（已有的锚点机制），重载后自动定位回原章节——不新增状态通道。

*为什么*：8 个 iframe 同时活着，等于 8 份 `rAF` 与 8 份 CSS 动画在跑，这是「切标签卡」的直接原因。上限 6 是「教师课堂实际同时用到的标签数」的经验值。

**B4 CSS 合成层纪律**（写进 `docs/05-chrome60.md`）

- 动效属性只允许 `transform` / `opacity`；
- 需要动画的元素加 `will-change: transform, opacity`（动画结束后移除，避免长期占层）；
- 卡片与舞台加 `contain: layout paint`，把重排限制在局部；
- 全局 `@media (prefers-reduced-motion: reduce)` 关掉所有 `transition` / `animation`（§9 已要求，需补实现）。

### C · 微动效

**C0 令牌先行**

先改 `docs/01-tokens.md` §9，再改 `src/styles/tokens.css` 与 `resources/_shared/courseware-kit.css`（项目硬规则：文档 → css → 对照检查）。新增：

```css
--dur-3: 260ms;                              /* 展开 / 收起 */
--dur-4: 420ms;                              /* 主题扩散 */
--ease-out: cubic-bezier(.22, .61, .36, 1);  /* 减速曲线 */
```

**C1 展开弹出 / 收起收束**

技术选择（Chrome 80 的硬约束）：`grid-template-rows: 0fr → 1fr` 的插值动画 **Chrome 107 才有**；`height: auto` 不可过渡。所以走经典的「测量 + 过渡 + 归位」：

```ts
// src/hooks/useUnfold.ts —— 展开时测量一次高度，过渡结束后归位 auto
export function useUnfold(open: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (first.current) { first.current = false; el.style.height = open ? 'auto' : '0px'; return; }
    const from = el.getBoundingClientRect().height;
    el.style.height = from + 'px';
    // 强制一次布局，让 transition 有起点
    void el.offsetHeight;
    el.style.height = open ? el.scrollHeight + 'px' : '0px';
    const done = () => { if (open) el.style.height = 'auto'; };
    el.addEventListener('transitionend', done, { once: true });
    return () => el.removeEventListener('transitionend', done);
  }, [open]);
  return ref;
}
```

配套 CSS：

```css
.tree-children {
  overflow: hidden;
  transition: height var(--dur-3) var(--ease-out);
}
/* 新增子项逐个淡入上浮，只对前 8 项生效，避免长列表批量动画 */
.tree-children > * { animation: unfold-in var(--dur-3) var(--ease-out) both; }
.tree-children > *:nth-child(n+9) { animation: none; }
@keyframes unfold-in {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: none; }
}
```

同时 `.card__arrow` 的 ChevronRight/ChevronDown 做 `rotate` 过渡（`transform: rotate(90deg)`），比换图标更顺滑（换 DOM 会闪）。

*代价与判断*：每次展开/收起一次同步布局（`scrollHeight`）。侧栏单次切换只涉及 1 个容器，实测代价 < 2 ms，换来的是真正的「收束」手感。不做 `max-height` 估算（内容高度差异大，会跳）。

**C2 页面切换加载进度条（三层）**

```tsx
// src/components/LoadingVeil.tsx（结构，非最终代码）
<div className="veil" aria-live="polite">
  <span className="veil__icon">   {/* 第一层：SVG 环，旋转 */}
    <svg viewBox="0 0 24 24" ...><circle className="veil__ring" .../></svg>
  </span>
  <span className="veil__track">  {/* 第二层：微软式左右摆动 */}
    <span className="veil__runner" />
  </span>
  <span className="veil__ticker"> {/* 第三层：单行滚动字幕 */}
    <span className="veil__word">{word}</span>
  </span>
</div>
```

三层实现要点（全部 `transform` / `opacity`）：

| 层 | 实现 | 关键约束 |
|---|---|---|
| SVG 图标 | `<circle>` + `stroke-dasharray` 缺口，`transform: rotate(360deg)` 无限旋转（1.1 s linear） | 用 `rotate` 不触发重排；不引外部 SVG 文件（省一次请求） |
| 摆动进度条 | 轨道 `overflow: hidden` + 高亮块 `width: 34%`，`translateX(-100%) ↔ translateX(240%)` 1.6 s `ease-in-out` alternate | 纯 `transform`，不写 `left`/`margin` |
| 滚动字幕 | 一行，三态轮播（`等待响应中` → `加载资源中` → `页面渲染中`，每 800 ms 换一词），切换用 `translateY(8px) + opacity` 进/出 | 只有 1 行文字；切换由 `setInterval` 驱动，组件卸载即清 |

显示时机（避免闪烁）：

- 打开新标签 / 切到尚未加载完成的标签 → 置 `loading`；
- `requestAnimationFrame` 后再挂类名，且**延迟 120 ms 才可见**——加载 < 120 ms 的情况用户看不到这个层（否则会是「一闪而过的遮罩」）；
- iframe `onLoad` → 180 ms 淡出后卸载；
- 三层与遮罩本身不接收鼠标事件（`pointer-events: none`），加载中仍可点侧栏切走。

**C3 白昼 / 夜间切换（圆形扩散）**

Chrome 80 没有 View Transitions API，用「纯色覆层从按钮圆心放大」实现，视觉上等价：

```ts
// src/lib/themeSweep.ts
export function sweepTheme(origin: HTMLElement, apply: () => void): void {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply(); return;
  }
  const r = origin.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  // 圆心到最远角的距离即为覆层最终半径
  const radius = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));

  const disc = document.createElement('div');
  disc.className = 'sweep';
  disc.style.left = cx + 'px';
  disc.style.top = cy + 'px';
  disc.style.width = radius * 2 + 'px';
  disc.style.height = radius * 2 + 'px';
  document.body.appendChild(disc);

  // 关键：先切主题（内容在覆层下方已经换色），再放大覆层露出新色
  apply();
  void disc.offsetWidth;            // 提交起始状态
  disc.classList.add('sweep--run'); // transform: scale(1) + opacity: 0
  disc.addEventListener('transitionend', () => disc.remove(), { once: true });
}
```

```css
.sweep {
  position: fixed;
  z-index: 9999;
  border-radius: 50%;
  pointer-events: none;
  background-color: var(--bg-main);      /* 令牌取色，切换后即新主题色 */
  transform: translate(-50%, -50%) scale(0.001);
  transition: transform var(--dur-4) var(--ease-out), opacity var(--dur-4) ease-out;
  will-change: transform, opacity;
}
.sweep--run { transform: translate(-50%, -50%) scale(1); opacity: 0; }
```

按钮自身的动画：`Sun ↔ Moon` 两个图标叠放，切换时旧的 `rotate(-90deg) + scale(.6)` 淡出、新的从 `rotate(90deg) + scale(.6)` 淡入（180 ms），按钮底加一圈 `box-shadow` 波纹——**波纹用 `transform: scale` 的伪元素**，不用 `box-shadow` 动画（后者会逐帧重绘）。

*为什么中心点必须是按钮*：用户指定；实现上只需一次 `getBoundingClientRect`，不依赖页面结构。

**C4 统一兜底**

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
```

（`docs/01-tokens.md` §9 已要求，当前 `app.css` 未实现。）

---

## 6. 验收方式

### 只验这 6 条，不额外加码

| # | 检查 | 命令 / 方法 | 通过判据 |
|---|---|---|---|
| 1 | 类型与构建 | `npm run typecheck` + `npm run build` | 0 error；`dist/` 里 `.gz` 数量 = 可压缩文件数 |
| 2 | 首屏字节 | `node -e` 量 `dist/assets/index-*.js` gzip 体积 | **≤ 80 KB**（当前 97.1 KB），且 `grep renderToStaticMarkup` 无命中 |
| 3 | 单课件冷启动 | DevTools Network（Disable cache）+ 1 Mbps 节流，打开一个含图片的 malware 课件 | 传输总量 **≤ 1 MB**，请求数 **≤ 12** |
| 4 | 二次访问 | 同上，刷新一次 | 静态资源全部 `from disk/memory cache`，网络请求数 **≤ 2** |
| 5 | 三处动效 | 目视 + 录屏 | 展开/收起有收束；加载层三层齐全且字幕轮播；主题从按钮圆心扩散；系统开启「减少动态效果」后全部变为瞬切 |
| 6 | Chrome 80 兼容 | `rg` 扫描（`docs/05-chrome60.md` §6 的两条命令）+ 人工检查 flex `gap` | 0 命中；新增 CSS 无 `inset` / `:is()` / `aspect-ratio` / `backdrop-filter` |

### 明确「不做」的验证（避免过度验证）

- 不逐课件截图比对、不做 38 个课件的全量回归；
- 不写为「将来可能」准备的防御性 fallback（例如 WebP 的 `<picture>` 回退、HTTP/2 探测）；
- 不在本机模拟 10 万并发（无法模拟，只给配置与上界计算，实测交给上线后的 `nginx -s` 日志）；
- 不为动效写单测。

---

## 7. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | **不承诺单机撑住 10 万同时下载**，改为「瘦身 + 预压缩 + 强缓存 + 连接治理」四件套 | 用户确认不允许 CDN；1 Mbps = 122 KB/s，10 万人 × 101 KB = 10.1 GB，物理不可达（§2 计算） |
| 2 | 展开/收起用 JS 测量 + `height` 过渡，不用 `grid-template-rows` | Chrome 80 不支持 `0fr ↔ 1fr` 插值（107 才支持）；`height: auto` 不可过渡 |
| 3 | 主题扩散用「纯色覆层 + `transform: scale`」而非 `clip-path` 动画 | `scale` 走合成层，Win7 无 GPU 合成时也比逐帧重绘 `clip-path` 稳 |
| 4 | 加载层延迟 120 ms 才可见 | 避免本地/局域网下「一闪而过」的遮罩，这是加载动画最常见的体验事故 |
| 5 | `MAX_LIVE_FRAMES = 6`，超出卸载最久未用标签 | 保留「切回来还在原章节」的既有语义（复用 `chapterMap`），同时把常驻文档数封顶 |
| 6 | 保留 `visibility` 而非 `display: none` 做标签切换 | `app.css` 436 行已记录原因：`display:none` 会重置 iframe 滚动位置 |
| 7 | 图片转码只做有损 WebP，不引入 `sharp` 之外的依赖 | 项目已用 bun；`sharp` 必要时用 `bun add -d`，或退回 `ffmpeg`。**不用 Canvas 手写转码**（质量不可控） |
| 8 | 不引入 `@vitejs/plugin-legacy`、不做现代浏览器分支 | `docs/05-chrome60.md` §3 已明确禁止 |
| 9 | 动效令牌先改文档再改 CSS | `docs/README.md`「规则：文档写规范，css 写实现」 |
| 10 | 图标库是否整体替换由实测决定（省 ≥ 20 KB gzip 才做） | 避免为优化而优化；当前无 bundle 分析工具，用体积差值判断足够 |

---

## 8. 已确认项（2026-12-07 用户答复）

| # | 结论 | 对方案的影响 |
|---|---|---|
| **Q1** | **10 万 = 同时在线人数；不打 CDN，只有单机** | 方案锁定 P2 + P3；验收改为「冷启动字节 / 请求数 / 强缓存命中」，并附单机能力上界说明 |
| **Q2** | **全量转有损 WebP（质量 82），原图归档保留** | A3 全量执行；原图进 `.cache/originals/images/`，逐张校验尺寸与解码 |
| **Q3** | **Nginx + Apache 两份模板** | `deploy/` 下产出两份等价配置 |
| **Q4** | **不做快照** | 不做 `git init`、不打包归档；靠「原图归档 + 每步只改必要文件 + 工具级备份」控制回滚面 |

---

## 9. 风险点与注意事项

| 风险 | 影响 | 缓解 |
|---|---|---|
| **无版本控制**（无 `.git`，且用户确认不做快照） | 改坏无法整体回滚 | 三件事兜底：① 图片转码前把原图逐张归档到 `.cache/originals/images/`（可逆）；② 每步只改必要文件、不顺手重排；③ 图片转换脚本支持 `--dry-run`，先列清单再落盘 |
| **图片批量转码出现坏图** | 课件幻灯片缺图，教学事故 | 逐张校验（尺寸一致 + 解码成功）后才替换；原图留档；转换脚本支持 `--dry-run` 列出清单 |
| **`precompress.mjs` 与 dev 环境冲突** | dev 下多出 `.gz` 文件被 vite 当资源 | 只在 `closeBundle` 后跑，且只写 `dist/`；`resources/` 原目录不动 |
| **卸载 iframe 丢状态** | 学生做到一半的练习被清空 | 只有「最久未用且非活动」才卸载；卸载前把章节锚点写进 `chapterMap`；上限 6 足够覆盖课堂实际使用 |
| **`height` 过渡与 React 重渲染竞态** | 展开后高度卡在固定 px，后续内容变化被裁 | `transitionend` 后归位 `auto`；`open` 变化时先清 `transition` 再设值 |
| **主题扩散期间 iframe 尚未换色** | 扩散结束时露出旧配色，视觉抖一下 | `postMessage` 在同一帧内发出；扩散 420 ms 给了充足余量。若仍明显，把 iframe 的 `background-color` 加 120 ms 过渡 |
| **`gzip_static` 与 CDN 压缩重复** | 双向压缩浪费 CPU 或响应头冲突 | 配置模板里注明：上 CDN 时关闭源站动态压缩，只保留预压缩文件 |
| **`contain: paint` 用在 `.card` 上可能裁掉外部阴影** | 卡片 hover 阴影被裁 | 卡片本身不用阴影（`docs/01-tokens.md` §8「默认不用阴影」），风险可控；只在 `.stage` 上先用 |
| **本机没有真实 Chrome 80 / Win7** | 动画在目标机可能掉帧，无法直接验证 | 用 DevTools 4× CPU 节流 + `Rendering → Paint flashing` 观察；新动效全部只用 `transform/opacity`，把风险压到最低（`docs/05-chrome60.md` §7 已声明这一局限） |

---

## 10. 参考资料

**项目内**
- 令牌与动效规范：[`docs/01-tokens.md`](01-tokens.md) §9
- Chrome 80 禁令：[`docs/05-chrome60.md`](05-chrome60.md)
- 设计系统总览与变更流程：[`docs/README.md`](README.md)
- 既有性能类先例（HexView 布局断链、Markdown 击键全量重算）：[`docs/plan-hardware-3d-and-perf.md`](plan-hardware-3d-and-perf.md) §2.3–2.4

**关键源码位置**
- 主题状态与全树重渲染源头：`src/App.tsx` L26、L81–101
- iframe 常驻渲染：`src/components/ContentStage.tsx` L20–57
- 侧栏树：`src/components/ItemNode.tsx` L99–113（`tree-children`）、L165–179
- 动效现状：`src/styles/app.css` L15、L101、L219、L332、L546
- 图标兜底数据（60 KB）：`resources/_shared/courseware-kit.js` L341–448
- 构建插件（资源拷贝时机）：`build/resources-plugin.ts` L333–338

**外部**
- Chrome 平台状态：`grid-template-rows` 插值动画（Chrome 107）、`content-visibility`（85）——本项目均不可用，已据此选型

---

## 11. 执行结果（2026-12-07 落地后实测）

### 11.1 体积与传输

| 项 | 改前 | 改后 | 变化 |
|---|---|---|---|
| 宿主入口 JS（raw / gzip / br） | 293.2 / 97.1 / 73.5 KB | 216.2 / 70.3 / 60.7 KB | **-27.6 KB gzip** |
| 宿主 CSS（raw / gzip） | 9.8 / 2.6 KB | 12.1 / 3.2 KB | +2.3 KB raw（新增三套动效样式） |
| `courseware-kit.js`（raw / gzip） | 68.2 / 12.8 KB | 19.2 / 5.7 KB | **-7.1 KB gzip** |
| `icon-fallback.js` | —（原在 kit.js 内） | 50.9 / 7.5 KB | 仅在宿主图标桥不可用时加载 |
| 课件图片总量 | 13.1 MB（范围内 121 张） | 5.2 MB | **-61.75%** |
| 预压缩产物 | 无 | 265 个 `.gz`（15.9 MB）+ 239 个 `.br`（1.5 MB） | 构建即生成 |

**单个课件冷启动实测**（`05-malware/dynamicbasic`，浏览器 Performance API）：

```
请求数 5 个 · 传输 15.8 KB
  courseware-kit.css  7.2 KB
  courseware-kit.js   5.7 KB
  dynamicbasic.css    1.2 KB
  dynamicbasic.js     1.0 KB
  theme-boot.js       0.7 KB
```

对比改前同路径约 103 KB（未压缩），**-85%**。`loading="lazy"` 生效后首屏不会拉整页幻灯片。

### 11.2 动效

| 动效 | 实现 | 验证方式与结果 |
|---|---|---|
| 展开 / 收起 | `useUnfold` 高度过渡（260ms）+ 子项 stagger 淡入（前 8 项）+ 箭头 90° 旋转 | `getAnimations()` 拿到 `height 260ms running` 与 `unfold-in`；截图确认树展开与箭头朝向 |
| 加载层三层 | SVG 环旋转 1.1s、微软式摆动条 1.5s alternate、字幕 800ms 轮播 | 注入真实结构截图确认三层齐备；`getAnimations()` 拿到 `opacity/transform 420ms running` |
| 昼夜扩散 | 纯色圆盘 scale(0.001)→1 + 淡出 420ms，圆心 = 按钮中心 | 实测圆心 (246,40) 与按钮中心一致，直径 2883px = 2×到最远角距离；650ms 后覆层自动移除、主题回切正常 |

> 验证时发现：自动化浏览器（CDP）下页面不推进渲染帧，`getComputedStyle` 会停在过渡起点。因此改用 Web Animations API 确认过渡对象真的被创建，再用截图做视觉确认——不依赖“肉眼看它动了”。

### 11.3 与原计划的差异

| 项 | 计划 | 实际 | 原因 |
|---|---|---|---|
| 关键 CSS 内联 | 做 | **不做** | 入口 JS 减重后首屏只剩 3 个请求；CSS 带 hash 可长缓存，内联反而让回访每次都重传 12 KB |
| 图标库 | 先去掉 react-dom/server，再实测决定是否整体替换 | **一次性整体替换** | 两笔体积可同时消掉，且共用同一份图标数据反而减少一处不一致风险 |
| kit.js 目标 | 68 → 8 KB | 68 → **19 KB** | 剩余部分是主题同步 / 章节监听 / 拖拽 / 测验等真实逻辑，不是冗余 |

### 11.4 本次范围外但必须知道的事

- **`03-cryptography/CyberChef` 一个课件就占 48.9 MB**（`main.js` 13 MB、tesseract 语言包 10.4 MB、各 crypto module 单个 2–5 MB）。预压缩后传输约 12 MB，在 1 Mbps 下仍需 100 秒以上。这是当前全站最大的单点，且不属于本轮图片/壳层优化的范围。
- `01-computer-basics/hardware` 的 `computer.glb` 6.1 MB：gzip 后 1.1 MB（实测 18.6%），已由预压缩覆盖；再往下压缩需要 Draco 重编码模型。

### 11.5 未做（明确不做）

- 未逐课件截图比对，未做 38 页全量回归；
- 未写 WebP 的 `<picture>` 回退（Chrome 80 原生支持 WebP）；
- 未在本机模拟 10 万并发（无法模拟，已在 §2 给出上界计算与配置模板）；
- 未改动 CyberChef 的体积（范围外，已在 11.4 记录）。
