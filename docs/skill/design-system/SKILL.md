---
name: design-system
description: GoodStudy 交互式课件平台的设计系统。要新写或改造课件页面、调整配色/字号/间距、判断某个 CSS 能否用于 Chrome 80 时使用。含令牌表、组件清单、页面模板与验收清单。
---

# GoodStudy 课件设计系统

给课堂讲授用的交互式课件平台：左侧文件树选课件，右侧多标签 iframe，白昼/黑夜双主题。
这份 skill 是**执行手册**；权威规范在仓库 `docs/` 目录（01 令牌 / 02 布局 / 03 组件 / 04 页面组织 / 05 Chrome80 / 06 迁移 / 07 文案）。

## 什么时候用

- 新建一个课件页面，或把老课件改造成新风格
- 改配色、字号、间距、圆角
- 不确定某个 CSS/JS 写法能不能跑在 Chrome 80 / Windows 7
- 评审一个页面"是否合规范"

## 三条铁律

1. **Chrome 80 / Windows 7 可运行**。禁用：flex 容器的 `gap`、`inset`、`:focus-visible`、`:is()/:where()`、`aspect-ratio`、`backdrop-filter`、`color-scheme`、`scrollbar-width`；JS 禁用逻辑赋值 `||= &&= ??=`、`.at()`、`Object.hasOwn`、`replaceAll`、`structuredClone`。
2. **令牌封闭**。色值/字号/间距只能来自令牌表；要新增先改 `docs/01-tokens.md`，再同步两个 css。组件里出现 `#rrggbb` 就是缺陷。
3. **内容不改，只改皮**。课件的措辞、例子、数据是教学资产，改造时一字不改（除非用户明确要求做内容修订）。

## 令牌速查

| 类别 | 令牌（白昼 / 夜间） |
|---|---|
| 底 | `--bg-main` `#ffffff` / `#181a1e`；`--bg-side` `#f3f1ec` / `#1f2126`；`--bg-cat` `#fbfaf7` / `#24272d`；`--bg-card` `#ffffff` / `#2c3037` |
| 线 | `--border` `#d8d4ca` / `#33363d`；`--border-strong` `#c2bcae` / `#454952` |
| 字 | `--text` `#232019` / `#dedcd6`；`--text-dim` `#6e6a61` / `#8b8880`；`--text-faint` `#9a9589` / `#6a6760` |
| 强调 | `--accent` `#2a6fbb` / `#7fb0e8`；`--accent-fill` `#3577cd` / `#234a75`；`--accent-fg` `#ffffff`；`--accent-soft` `#e8eef6` / `#2a3542` |
| 语义 | `--ok` `#2f8a5b` / `#6fc08c`；`--warn` `#a86f0d` / `#d8a94a`；`--danger` `#b8412f` / `#e07a68`；`--info`（同 accent）；各配 `-soft` 浅底 |
| 字号 | `--fs-xs` 12 / `--fs-sm` 13 / `--fs-md` 14（正文基准） / `--fs-lg` 16 / `--fs-xl` 20 / `--fs-2xl` 26 |
| 行高 | `--lh-tight` 1.35 / `--lh-normal` 1.6 / `--lh-body` 1.75；正文栏宽 `--measure` 68ch |
| 间距 | `--sp-1` 4 / `--sp-2` 8 / `--sp-3` 12 / `--sp-4` 16 / `--sp-5` 24 / `--sp-6` 32 / `--sp-7` 48 / `--sp-8` 64 |
| 圆角 | `--radius-sm` 3 / `--radius` 4 / `--radius-md` 8 / `--radius-pill` 10 |
| 阴影 | `--shadow-1`（轻）/ `--shadow-2`（灯箱）。**默认不用阴影**，靠 1px 描边分层 |

**美学约束**：不用渐变背景、不用彩色阴影、不用 24px 大圆角、不用 `backdrop-filter`、不堆漂浮卡片。这些是"AI 味"的来源。

## 组件（类名 + 交互钩子）

页壳：`.cw-page` `.cw-head` `.cw-crumbs` `.cw-title` `.cw-lead` `.cw-body` `.cw-foot` `.cw-pager`

内容：`.cw-card` `__head/__title/__body/__meta`、`.cw-badge--{accent,ok,warn,danger,info,neutral}`、`.cw-callout--{info,ok,warn,danger}`、`.cw-table`、`.cw-pre`、`.cw-code`、`.cw-steps`、`.cw-terms`、`.cw-figure`、`.cw-compare`、`.cw-prose`、栅格 `.cw-grid--2/--3`

交互（`resources/_shared/courseware-kit.js` 自动接管）：

| 钩子 | 作用 |
|---|---|
| `data-kit-lightbox`（图片属性） | 点击放大，Esc 关闭 |
| `data-kit-quiz` + `[data-quiz-score]` + `[data-quiz-reset]` + `.cw-quiz__q[data-answer]` | 即时判分 |
| `data-kit-flip` | 3D 翻牌（容器需定高） |
| `data-kit-fold` | 折叠面板 |
| `data-kit-tabs` + `.cw-tabs__tab[data-tab]` + `[data-tabs-panel]` | 选项卡 |
| `data-kit-dnd` + `.cw-dnd__item[data-answer]` + `.cw-dnd__zone[data-accept]` | 拖拽归类 |

## 最短可用页面

```html
<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>页面标题 · 课件名</title>
<link rel="stylesheet" href="../../../_shared/courseware-kit.css">
<script src="../../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">
  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">课件名</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">第 1 章</li>
    </ol>
    <h1 class="cw-title">页面标题</h1>
    <p class="cw-lead">一到两句导语，说清这一页解决什么问题。</p>
  </header>
  <main class="cw-body">
    <p class="cw-prose">正文……</p>
  </main>
  <footer class="cw-foot">
    <span class="cw-pager__spacer" aria-hidden="true"></span>
    <span class="cw-pager__index">01 / 10</span>
    <a class="cw-pager cw-pager--next" href="02-xxx.html">
      <span class="cw-pager__dir">下一章</span>
      <span class="cw-pager__name">下一章标题</span>
    </a>
  </footer>
</div>
<script src="../../../_shared/courseware-kit.js"></script>
</body>
</html>
```

**路径**：`pages/` 下用 `../../../_shared/`，课件根用 `../../_shared/`。写错会白屏且 dev 不报错。

## 课件结构契约（单文件）

一个课件 = **一个 `index.html` + 一个 `assets/` 目录**。章节都在这个 HTML 里。

`resources/<分类>/<课件>/item.json`：

```json
{
  "name": "计算机发展史", "description": "四代技术演进与三条分类主线",
  "icon": "History", "order": 1,
  "main": "index.html",
  "chapters": "auto"
}
```

- `chapters: "auto"` → 扫描器读 `main` 指向的 HTML，把章节自动变成侧栏子目录（章节数 ≥ 2 才挂）。
- 手写 `children` 仍支持且优先级更高，节点用 `entry`（独立页）或 `anchor`（本章节锚点）。

页面里的章节必须这样标：

```html
<section class="cw-chapter" id="eras" data-title="技术代际：四代演进" data-desc="核心电子器件的变化">
  <span class="cw-chapter__index">第 2 章 / 共 10 章</span>
  <h2 class="cw-chapter__title">技术代际：真正按“核心电子器件”演进</h2>
  <div class="cw-chapter__body">…正文…</div>
</section>
```

`id` 必须唯一且**发布后不要改**（锚点、标签归属、展开态都依赖它）。

**相对路径**：`index.html` 在课件根 → 共享资产用 `../../_shared/`，本课件资产用 `assets/`。

⚠️ **JS 里的路径常量也要跟着改**：`assets/<课件>.js` 里的 `var IMG = 'assets/img/'` 相对的是页面，不是 js 文件。
搬家时漏改会静默丢图——而且 dev 服务器把缺失路径 fallback 成 index.html 返回 200，看不出来。用 `node scripts/check-assets.mjs` 校验 content-type。

## 交互与联动约定

| 行为 | 规则 |
|---|---|
| 点课件卡片 | 展开子目录 + 打开（第一章） |
| 点章节 | 复用同一个标签，`postMessage({type:'goodstudy-goto', anchor})` 滚动定位 |
| 标签粒度 | 一个课件一个标签，不是一个章节一个标签 |
| 滚动指示 | 课件内 `KitSpy` 观察 `.cw-chapter` 上报当前章节，宿主点亮侧栏 `.card--current`；`iframe` 用 `visibility` 隐藏以保留滚动位置 |
| 主题 | `localStorage['courseware-theme']` + `postMessage` 双向；课件侧用 `CoursewareKit.theme.set()`，**不放假按钮** |
| 图标 | `<i class="cw-icon" data-lucide="Name" data-lucide-size="16"></i>`，**不用 emoji** |

新增图标要两处都加：`src/lib/icons.tsx` 的 `ICONS` + `resources/_shared/courseware-kit.js` 的 `FALLBACK_ICONS`。

## 验收清单

工程：

- [ ] `npx tsc --noEmit` 通过、`npm run build` 通过
- [ ] 产物无禁用 JS 语法（`||=` `.at(` `Object.hasOwn` `replaceAll`）
- [ ] 本页 CSS 无写死色值（令牌定义除外）
- [ ] 所有 `href` / `src` 指向的文件真实存在

页面：

- [ ] 只有一个 `<h1>`，标题是中文短句（不要英文引导行、不要对仗标题）
- [ ] 长段落包 `.cw-prose`；多列用 `.cw-grid`（不给 flex 加 `gap`）
- [ ] 图片有 `alt` 与显式高度（无 `aspect-ratio`），需要放大的加 `data-kit-lightbox`
- [ ] 白昼、夜间各看一遍，文字对比度够、无溢出、元素不重叠
- [ ] 交互逐个点过：翻牌/测验/拖拽/折叠/选项卡

## 常见失败

| 现象 | 原因 |
|---|---|
| 整页样式全丢 | `_shared` 路径层级错（`../_shared` vs `../../../_shared`） |
| 夜间模式闪白 | 漏了 `<head>` 里的 `theme-boot.js`，或它被放在 body 末尾 |
| 交互没反应 | `data-kit-*` 拼错；或元素被 JS 后插入（需在插入后重新初始化，用 `window.CoursewareKit.initXxx()`） |
| 翻牌文字被裁 | `.cw-flip` 高度不够，加高或精简文案 |
| 夜间看不清 | 用了语义色当装饰色，或留了写死的深色/浅色值 |
| 侧栏没有章节 | 章节 section 缺 `id`，或 item.json 少了 `chapters: "auto"`，或只有一章 |
| 点章节开了一堆标签 | 标签 id 用了章节 id；应为课件 id |
| 图标不显示 | `data-lucide` 名字不在白名单且不在 FALLBACK_ICONS，或漏了 `class="cw-icon"` |
| 跳转后标题被裁 | 章节缺 `scroll-margin-top`（kit 已内置，除非自己覆盖了） |
