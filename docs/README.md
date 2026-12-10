# GoodStudy 课件设计系统

课堂授课用的交互式课件平台：左侧文件树选课件，右侧多标签 iframe 展示，白昼/黑夜双主题。
本目录是**这套平台唯一的视觉与文案规范来源**，约束宿主壳层与全部 60 个课件页面。

## 谁该读

| 角色 | 从哪读起 |
|---|---|
| 要新写一个课件页面 | `04-courseware-page.md` → `02-layout.md` → `03-components.md` |
| 要改配色/字号/间距 | `01-tokens.md`（改完必须同步两个 css） |
| 要接旧页面改版 | `06-migration.md` |
| 要确认某个 CSS 能不能用 | `05-chrome60.md` |
| 要写文案/标题 | `07-content-style.md` |
| AI agent | `skill/design-system/SKILL.md`（自带令牌速查与验收清单） |

## 文档地图

| 文件 | 内容 |
|---|---|
| `01-tokens.md` | **权威令牌表**：白昼/夜间双值、排版阶梯、间距、圆角、阴影、动效、禁止事项 |
| `02-layout.md` | 两层布局职责划分、课件页骨架 HTML、栅格、断点、打印、自检清单 |
| `03-components.md` | 17 个组件的类名、HTML 片段、状态类与交互约定 |
| `04-courseware-page.md` | 单个课件页的文件组织、38 页清单、命名与归属规则、新增课件步骤 |
| `05-chrome60.md` | **Chrome 60 / Windows 7 兼容基线**：四条总通道、CSS 渐进增强写法、JS 禁用清单、双产物分流、垫片、扫描器 |
| `06-migration.md` | 旧页 → 新风格的逐项对照与替换顺序 |
| `07-content-style.md` | 文案语气、标题写法、标点、术语一致性、投影可读性 |
| `09-data-analysis.md` | 数据分析分类 5 个课件的专属规范（章节划分、类名映射、内联色改造） |
| `10-cryptography.md` | 密码学 5 个课件的专属规范（令牌映射、语义色收敛、可视化组件、兼容修复清单） |

## 实现的单一事实源

| 层 | 实现文件 | 对应文档 |
|---|---|---|
| 宿主壳层令牌与样式 | `src/styles/tokens.css`、`src/styles/base.css`、`src/styles/app.css` | 01、02 |
| 课件内容层令牌与组件 | `resources/_shared/courseware-kit.css` | 01、02、03 |
| 课件共享交互 | `resources/_shared/courseware-kit.js` | 03 |
| 图标兜底数据（仅在宿主图标桥不可用时按需加载） | `resources/_shared/icon-fallback.js` | 03 §20 |
| 主题首屏引导 | `resources/_shared/theme-boot.js` | 01 §10 |
| **Chrome 60 运行时垫片** | `resources/_shared/polyfill-chrome60.js` | 05 §5 |

**规则**：文档写规范，css 写实现。改任何令牌/组件，顺序固定为 **改文档 → 改 css → 跑对照检查**。只改 css 不改文档，视为缺陷。

## 单文件课件

一个课件 = 一个 `index.html` + 一个 `assets/` 目录。章节都在这个 HTML 里，写成 `<section class="cw-chapter" id="…" data-title="…">`；
`item.json` 写 `chapters: "auto"`，扫描器在构建期把章节读出来生成侧栏子目录。详见 `04-courseware-page.md`。

侧栏交互：点课件卡片 = 展开 + 打开；点章节 = **复用同一个标签**并滚动定位（一个课件一个标签，不是一个章节一个标签）。
主题靠 `localStorage['courseware-theme']` + `postMessage` 双向同步，界面只有宿主一个开关。
内容里不用 emoji，图标走 `<i class="cw-icon" data-lucide="…">`，见 `03-components.md` §20。

## 三条不可协商的约束
1. **Chrome 60 + Windows 7 可运行**。现代浏览器跑现代代码，降级只在 Chrome 60 生效：CSS 走「老写法在前 + 新写法在后」的渐进增强，语法走构建期转译，缺失 API 走路能力检测垫片，宿主产物用 `type=module` + `nomodule` 双通道分流。详见 `05-chrome60.md`。
2. **令牌封闭**。色值、字号、间距只能来自 `01-tokens.md` 的登记项；新增要先改文档。
3. **内容不改，只改皮**。课件正文措辞、例子、数据是教学资产，改版时一字不改（除非专项内容修订）。

## 变更流程

```
改 docs/01-tokens.md  →  改 src/styles/tokens.css + resources/_shared/courseware-kit.css
                      →  跑 node scripts/check-tokens.mjs（令牌一致性对照）
                      →  跑 node scripts/check-chrome60.mjs（Chrome 60 静态把关）
                      →  npm run build（含宿主双产物生成与语法断言）
                      →  白昼/夜间各看一页代表作
```

## 目录位置约定

```
GoodStudy/
├─ docs/                                    ← 本目录
├─ src/                                     宿主源码（React + Vite）
├─ resources/
│  ├─ _shared/                              课件共享资产（无 category.json，不被扫描成分类）
│  │  ├─ courseware-kit.css
│  │  ├─ courseware-kit.js
│  │  ├─ icon-fallback.js                   图标兜底数据（50 KB，按需加载）
│  │  ├─ polyfill-at.js
│  │  ├─ polyfill-chrome60.js               Chrome 60 运行时垫片（nomodule 引入，现代浏览器不下载）
│  │  └─ theme-boot.js
│  └─ <分类>/<课件>/
│     ├─ item.json                          元数据 + 章节来源（chapters: "auto"）
│     ├─ index.html                         唯一页面，内含全部 section.cw-chapter
│     └─ assets/                            本课件专属 css/js/img
└─ build/resources-plugin.ts                资源扫描插件
```
