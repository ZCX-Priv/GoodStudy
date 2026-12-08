# 10 · 密码学相关五个课件

> 本文件是 `resources/03-cryptography/` 下 5 个密码学课件的**专属规范**，补通用规范（01–07）没覆盖的部分。
> 通用规范照旧优先：色值、字号、间距来自 `01-tokens.md`；组件来自 `03-components.md`；页壳来自 `02-layout.md`；兼容来自 `05-chrome80.md`。
> 本文只登记「这一批课件特有」的东西：章节划分、令牌映射、语义色收敛、可视化组件、脚本改造点。

## 1. 适用范围

| 课件 | 原始来源 | 形态 | 章节 | 脚本 |
|---|---|---|---|---|
| 密码学基础 | `cmd.goodstudy.fun/crypto/` | 教学页（含 12 个实验台） | 6 | 89 KB |
| 哈希基础 | `cmd.goodstudy.fun/hashintro/` | 教学页（含交互图解） | 7 | 见 §2.2 |
| 加解密实训指导 | `cmd.goodstudy.fun/cryptoprac/` | 教学页（步骤引导） | 1 | 3 个外部脚本 |
| 区块链机制模拟器 | `cmd.goodstudy.fun/blockchain/` | 工具型（单屏） | 1 | 内联 |
| SM2 密钥对生成器 | `cmd.goodstudy.fun/sm2keygen/` | 工具型（单页） | 1 | 内联 |

**共同前提**：全部本地化，`item.json` 不保留 `url`。原始文件（含源站外部脚本）存 `.cache/originals/<slug>/`，是唯一回滚底本。

**离线化（2026-12 更新）**：`CyberChef/` 为官方 **v11.7.0** 构建产物（`index.html` + `assets/` + `modules/`，约 58 MB）。落地时删除了 `.gz`/`.br` 预压缩副本（本地静态服务不做内容协商，纯冗余 21.4 MB），并在外层加 `i18n/`：`zh.json` 词条、`i18n.js` 显示层中英切换、`theme-bridge.js` 跟随宿主白昼/黑夜主题。`item.json` 不保留 `url`。它依旧不是本设计系统的改造对象，界面样式保持官方原貌。

### 1.1 Chrome 80 降级流水线（2026-12 补）

CyberChef v11.7.0 的官方产物是按现代浏览器构建的，直接放进 Chrome 80 会在**两个层面**崩掉：

| 层 | 现象 | 根因 |
|---|---|---|
| 语法 | 打开就停在 `CyberChef encountered an error while loading.` + `Unexpected token '='`（`blob:` 脚本，line 2 / col 605139） | `assets/main.js` 把 5 个 Worker 的源码**以字符串内联**，其中 ChefWorker 里 YAML 解析器用了 `??=`（Chrome 85+）；字符串内容不会被任何构建工具降级 |
| 运行时 | 部分操作才报错 | 产物用到 `Object.hasOwn`（93）、`String.prototype.replaceAll`（85）、`Array.prototype.at`（92） |

修复不重打包、不改界面，只做产物后处理：

```bash
node scripts/downgrade-cyberchef-chrome80.mjs            # 执行降级（幂等：带 MARK 跳过）
node scripts/downgrade-cyberchef-chrome80.mjs --check     # 只体检目标文件，不写盘
node scripts/downgrade-cyberchef-chrome80.mjs --audit     # 全量审计，语法命中必须 0
```

改动面共 10 个目标（脚本会逐项打印前后体积）：

| 目标 | 处理方式 |
|---|---|
| `assets/main.js` 内联 `ChefWorker` | 解出源码 → 降级 → 注入 polyfill → 回填字符串字面量（本次报错就出在这段） |
| 内联 `Zip/Dish/Input/LoaderWorker` | 同上（它们也会 `importScripts` modules） |
| `modules/Code.js`、`Crypto.js`、`Hashing.js`、`Serialise.js` | 原地降级，保留 webpack IIFE 收口（`importScripts` 直接可用） |
| `assets/tesseract/tesseract-core.wasm.js` | 原地降级（UMD 尾，只降语法） |
| `i18n/compat.js` | 新增：主线程补 `Object.hasOwn` / `replaceAll` / `at` |
| `index.html` | 在 `assets/main.js` **之前**加载 `i18n/compat.js`（`defer` 顺序即执行顺序） |

三条踩过的坑（第 3 条是 2026-12-08 事故后补的）：

1. **esbuild 不降静态私有字段**（`static #x`）。`modules/Serialise.js` 里 cbor2 的 `class ll{static#t=new Map…}` 必须由脚本定向改写成 `static __gs_t`，否则解析照样炸。
2. **判据不能用「按 es2020 再压缩一遍比对」**：Chrome 80 已实装部分 ES2022 class 字段，按版本号比对会误报。脚本改为直接扫「Chrome 80 解析器会报错的语法」（`??=`、`||=`、`&&=`、`#private`、`static {}`），并跳过注释 / 字符串 / 模板插值 / 正则。
3. **改写 `static#x` 必须补空格**：terser 产物写的是 `static#t`（`static` 与 `#` 紧邻，语法合法）。直接替换 `#t` → `__gs_t` 会得到 `static__gs_t`——那是一个名叫 `static__gs_t` 的**实例字段**，`ll.__gs_t` / `this.__gs_t` 全是 `undefined`，`Serialise` 模块一 `importScripts` 就抛 `TypeError: Cannot read properties of undefined (reading 'get')`。

   后果比想象严重：错误是 `Uncaught (in promise)`，CyberChef 的 UI **不弹任何提示**；而 `ChefWorker.loadRequiredModules` 用 `forEach + importScripts` 同步加载，且不在 `_runRecipe` 的 try 块内——于是一次 recipe 命中 Serialise，**排在它后面的模块也全部不加载**，整条流水线安静地失败。用户看到的就是「界面正常，CBOR / BSON / MessagePack / Avro 这批操作点了没反应」。修复与复现证据见 `plan-cyberchef-serialise-repair.md`。

脚本现在带**双判据**，任一不过就非零退出、**不写盘**：

| 判据 | 做什么 | 拦得住的例子 |
|---|---|---|
| 语法 | `assertChrome80Safe()` 扫 `??=` / `\|\|=` / `&&=` / `#private` / `static {}` | `Unexpected token '='` 这一类 |
| 运行时 | 把每个产物丢进 `vm` 沙箱**真的执行一遍** | `static__gs_t` 这种「合法但跑不通」 |

只有语法判据是不够的——`static__gs_t` 是完全合法的 JS，语法扫描 0 命中、`new Function()` 也通过，直到用户点操作才炸。

**升级 CyberChef 时必须重跑**，否则新产物里的新语法会再次打穿 Chrome 80；跑完用 `--audit` 确认「语法命中 0 处」，并确认运行时自检全绿。体积增量约 +0.6 MB（58 MB 基线）。

### 1.2 中英双语层的边界（2026-12 补）

`i18n/` 的原则是**只改显示层**：操作名走 `data-gs-zh` + `::before`，原文不动；文本节点翻译前把原文存进 `WeakMap`，切回英文逐字还原。

但 CyberChef 有**一处逻辑直接读界面文字**，翻译就会把它打穿：

```js
// Controls.bakeClick（压缩后真实代码）
btn.textContent.indexOf("Bake") > 0 ? input.bakeAll()
  : btn.textContent.indexOf("Cancel") > 0 && worker.cancelBake(false, true)
```

翻译成「执行！/ 取消」之后两个 `indexOf` 都是 `-1`，两条分支都不进 →**点「执行！」完全空转**。而自动执行走 `silentBake`（直接对 ChefWorker 发消息），不经过这个按钮，所以症状只在「取消自动执行后点按钮」时出现，很容易被误判成「操作方式不对」。

修复在 `i18n.js` 的 `bindBakeFallback()`：给 `#bake` 再挂一个监听器——按钮是英文时直接 return（交给官方），是中文时由它接管，按 `app.baking` 判断执行还是取消。

两条踩过的坑：

1. **不能替换 `controls.bakeClick`**：按钮绑的是它的 bound 版本，换方法对已绑定的监听器无效（实测计数器始终为 0），必须在按钮上另挂监听器。
2. **给第三方工具做显示层翻译前，先搜一遍 `textContent` 参与逻辑判断的地方**：本轮全局扫描后只有 `bakeClick` 一处，其余 `textContent` 命中都是无关的框架字段。

## 2. 章节划分

### 2.1 密码学基础 · 6 章（`data-title` 即侧栏名称）

| # | id | data-title | 原英文引导行（已删） | 章节标题（保留） |
|---|---|---|---|---|
| 1 | `basics` | 基本思想 | FOUNDATIONS | 先看清两种基本变化 |
| 2 | `classical` | 古典密码 | CLASSICAL CIPHERS | 古典密码实验室 |
| 3 | `analysis` | 密码分析 | CRYPTANALYSIS | 密码分析与破译实验室 |
| 4 | `modern` | 现代密码 | MODERN CRYPTOGRAPHY | 现代密码体制 |
| 5 | `commercial` | 商用算法 | CHINESE COMMERCIAL ALGORITHMS | 我国的商用密码算法 |
| 6 | `quiz` | 总结自测 | REVIEW | 总结自测 |

- 侧栏名取原页 6 个 `.nav-item` 的文案（4 字），章节标题保留原 `h2`（`07-content-style.md` §2：导航要短、标题要准）。
- 英文引导行（`.sec-kick`）与编号（`.sec-num`）删除，序号改由 `.cw-chapter__index` 提供。
- 原 `aria-labelledby="basics-title"` 指向的 `h2` id 全部保留，`h2` 换成 `h2.cw-chapter__title`。

### 2.2 哈希基础 · 7 章

| # | id | data-title | 章节标题（保留） |
|---|---|---|---|
| 1 | `s1` | 哈希是什么 | 哈希是什么：给数据按一个指纹 |
| 2 | `s2` | 四大算法 | 四大算法档案：MD5 · SHA-1 · SHA-256 · SM3 |
| 3 | `s3` | 计算流程 | 一步步算哈希：指纹是怎么被磨出来的 |
| 4 | `s4` | 哈希实验室 | 哈希实验室：亲自动手改一个字符试试 |
| 5 | `s5` | 应用场景 | 五大应用场景：每个都能亲手操作 |
| 6 | `s6` | 彩虹表原理 | 彩虹表：用空间换时间的破解术 |
| 7 | `s7` | 学完自测 | 自测一下 |

原页 id 已是 `s1`–`s7`、锚点稳定，迁移时**不改 id**（侧栏子目录与锚点跳转都依赖它）。原页没有英文引导行；Google Fonts 外链（Noto Sans SC / IBM Plex Mono）删除，字体回到 `--font` / `--font-mono`。

### 2.3 三个单章课件

`cryptoprac` / `blockchain` / `sm2keygen` 均为 1 章（单章不挂侧栏箭头，同 `datajoinprac`）。它们**不切章**：状态机或整块面板是一个运行时整体，切开会断状态。

| 课件 | 页壳 | 说明 |
|---|---|---|
| 加解密实训指导 | `body.cw` + `.cw-page` | 左栏步骤目录 + 右栏单步详情 + 「我已完成」勾选 + 「下一步」。步骤文案来自 `assets/steps.js`（37.9 KB，原 `assets-guide/steps.js` 原样搬入）。**不再依赖 CyberChef 窗口**：源页必须用 `启动实训.bat` 起本地 CyberChef 才能走完流程，静态部署下那套跨窗口高亮必定失败，只会卡在「正在准备…」。保留的是可读、可推进的步骤指导，去掉的是「在 CyberChef 里高亮目标元素」这一步。 |
| 区块链机制模拟器 | `body.cw cw-app` | 单屏两栏（发起交易 / 矿工节点），`.cw-app__bar` 带「教学仿真」徽标；区块由脚本渲染，挖矿后新增区块 #N |
| SM2 密钥对生成器 | `body.cw cw-app` | 单屏工具，三节（这是什么 / 生成 / 使用提示），`.cw-app__bar` 带「教学工具」徽标 |

## 3. 令牌映射（密码学基础原本自带 25 个变量）

原页已用 CSS 变量，但命名是本课件私有的。迁移做法：删除原 `:root` 块，把所有 `var(原名)` 一次性改写成设计系统令牌（不要保留别名区，避免两套名字长期并存）。

| 原变量 | 令牌 | 说明 |
|---|---|---|
| `--ink` | `--text` | 正文墨色 |
| `--ink-2` / `--ink-3` | `--text-dim` / `--text-faint` | 次要 / 极弱 |
| `--line` | `--border` | 描边 |
| `--paper` / `--paper-2` | `--bg-main` / `--bg-side` | 页面底 / 次级底 |
| `--brand` | `--accent` | 原品牌橙 → 统一强调蓝 |
| `--brand-d` | `--accent-fill`（实心填充）或 `--accent`（文字/描边） | **必须按用途分**，见 §5 |
| `--brand-bg` | `--accent-soft` | 选中态浅底 |
| `--exe` / `--exe-bg` | `--accent` / `--accent-soft` | 三色分类收敛 |
| `--iat` / `--iat-bg` | `--info` / `--info-soft` | |
| `--dll` / `--dll-bg` | `--warn` / `--warn-soft` | |
| `--ok` / `--ok-bg` | `--ok` / `--ok-soft` | |
| `--note` / `--note-bg` | `--danger` / `--danger-soft` | 只用于真正的错误/危险态 |
| `--radius` / `--radius-sm` | 同名（值由 kit 提供：4 / 3px） | 原值 12 / 9px 必须丢弃 |
| `--shadow` / `--shadow-lg` | `--shadow-1` / `--shadow-2` | 默认不用阴影 |
| `--sans` / `--mono` | `--font` / `--font-mono` | Win7 只有微软雅黑 |

**统计（密码学基础实测）**：212 处变量改名、74 处字号收进 6 档、28 处圆角收进 4 档、219 处 padding/margin 收进 8 档、19 处 flex `gap` 转子项 margin、24 处散落色值换令牌。

## 4. Chrome 80 修复清单（密码学基础实测）

| 项 | 原数量 | 处理 |
|---|---|---|
| flex 容器内 `gap` | 26（删页壳后 19） | 删 `gap`，在同一选择器后追加 `> * + * { margin-left: … }`（换行容器用 `> * { margin-right; margin-bottom }`）；`flex-direction: column` 的容器直接 `display: grid` |
| `:focus-visible` | 2 | 改 `:focus`（注意：**选择器本身**也要改，不只是声明） |
| `backdrop-filter` | 1（原顶栏） | 随顶栏删除 |
| `scrollbar-width` | 1 | 随原导航删除；需要时用 `::-webkit-scrollbar` |
| `@media (forced-colors: active)` | 1 | 删除（Chrome 89+） |
| `clamp()` 字号 | 1（原 hero） | 随 hero 删除；字号一律走 6 档 |
| 彩色阴影 `rgba(228,87,46,.2)` | 1 | 删除（按钮不需要阴影） |
| 圆角 999 / 14 / 12 / 10 / 8 / 7 / 6 / 4 / 3 / 2 px | 28 处 | 收敛到 `--radius-sm`(3) / `--radius`(4) / `--radius-md`(8) / `--radius-pill`(10)，`50%` 只留给真正的圆点 |
| 字号 .6–3.8rem（29 档） | 74 处 | 按 px 映射到 6 档；可视化单字可按 `01-tokens.md` §5.1 派生 |
| `Object.hasOwn` | 1 | 改 `Object.prototype.hasOwnProperty.call` |
| `replaceChildren` | 10 | 抽一个本地 `replaceChildren(node, …nodes)` helper（内部 `while (firstChild) removeChild`），把 `X.replaceChildren(a, b)` 改成 `replaceChildren(X, a, b)` |
| 原页导航 `initPageNavigation` | 1 | 连同 `initPage()` 调用与 `api` 导出三处一起删 |

## 5. 语义色收敛：必须按「用途」而不是「原色名」映射

这是本批最容易出错的一处，密码学基础踩了两次：

1. **填充 vs 文字**：原 `--brand-d`（深橙）同时被用作按钮填充和链接文字。直接映射到 `--accent-fill` 会让文字在夜间变成 `#234a75` 深蓝压深底（对比度不足）；映射到 `--accent` 又会让实心填充在夜间变成浅蓝 `#7fb0e8`，白字压上去只有 2.26:1。
   规则：`background:` 用 `--accent-fill`，`color:` / `border-color:` 用 `--accent`，且 `--accent-fill` 上的文字固定 `--accent-fg`。
2. **三色分类色**：原 `.tile.exe/.iat/.dll` 与 `.lv-chip.exe/.iat/.dll` 用橙/青/黄区分分类。`01-tokens.md` §4 规定语义色只表达状态、不做装饰分类，因此 `.tile.* .th` 统一 `--accent-fill`，靠左侧 `border-color` 与列表圆点保留区分度。
3. **`.box.note` 不是错误**：原红色 `.box.note` 承载的是「关键问题提示」（如「密钥怎样先安全到达对方？」），不是错误，收敛到 `--info-soft` / `--info`；`.box.tip` 用 `--warn-soft` / `--warn`；`.box.info` 用 `--info`。
4. **深色输出块**：原 `.cipher-output` / `.challenge-cipher` / `.reuse-xor-output` 用 `background: var(--ink)`（墨色）+ 近白字。迁移后改 `--bg-cat` 底 + `--text` 字（夜间自动变深），不要保留「白底深字/深底白字」的反相面板——教学页里反相面板会与终端的深色语义混淆。

## 6. 可视化组件（本课件私有，写在 `assets/crypto.css`）

| 区块 | 类名 | 处理 |
|---|---|---|
| 字母映射 | `.alphabet-map` / `.alphabet-row` / `.alphabet-row span` | 26 列 `grid-template-columns: repeat(26, minmax(24px, 1fr))`，外层 `overflow-x: auto`；单字字号走 6 档，不放大 |
| 栅栏网格 | `.rail-grid` / `.rail-cell` / `.rail-cell.filled` | 填色用 `--accent-soft` + `--accent` 描边，保持原几何 |
| 猪圈符号 | `.pigpen-*` / `.pig-token` | 图形由 JS 生成 SVG，CSS 只控颜色（`stroke: currentColor`）与间距 |
| 摩斯键盘 | `.morse-board` / `.morse-char` / `.morse-symbol` / `.morse-tone` | wrap 容器用子项 margin 兜底 gap；播放中的指示点用 `--accent` |
| 异或位表 | `.xor-table` / `.table-scroll` | 等宽字体 + `--bg-cat`，外层横向滚动，不撑破 `.cw-page` |
| 流程图 | `.crypto-flow` / `.flow-node` / `.flow-arrow` / `.hybrid-flow` | 节点 `--bg-card` + 1px `--border`，高亮节点描边 `--accent`；不引入渐变/发光/连线动画 |
| 挑战与测验 | `.challenge-*` / `.quiz-*` / `.scenario-*` / `.algorithm-*` | 卡片化，状态靠 `data-state` + class，颜色只来自令牌 |

四条通用约束：

1. 几何尺寸用固定 px（`min-height`、`min-width`），**不要**用 `aspect-ratio`。
2. 单字/单值放大只允许 `calc(var(--fs-2xl) * n)`（n ∈ 1.5 / 2 / 2.5 / 3），且只写在课件私有 css。
3. 需要「面板里的深色块」时用 `--bg-cat`，不要自造深色；确实需要终端观感才用 `--sim-*`（见 `01-tokens.md` §12.3），本批 5 个课件均未使用。
4. 4 个折叠区保留原生 `<details>`，不换 `.cw-fold`（原生零成本，且不涉及 JS）。

## 7. 脚本改造：只删导航、只补兼容

`app.js` 是单 IIFE，`initPage()` 顺序调用 14 个 `init*`，每个实验台独立、互不依赖。

| 改动 | 数量 | 说明 |
|---|---|---|
| 删 `initPageNavigation` | 3 处（函数体 / `initPage()` 调用 / `api` 成员） | 原页 6 个 `.nav-item` 已删，函数体只剩 `scrollIntoView` 与 IntersectionObserver |
| `Object.hasOwn` → `Object.prototype.hasOwnProperty.call` | 1 | Chrome 93+ |
| `replaceChildren` → 本地 helper | 10 | Chrome 86+ |
| 其余 90 个函数、`CHALLENGE_DATA` / `QUIZ_QUESTIONS` / `COMMERCIAL_SCENARIOS` 数据 | 0 改动 | 题库与挑战文案逐字保留 |
| 持久化键 `crypto-lab:challenge-progress:v1` | 保留 | 与宿主 `courseware-theme` 不冲突 |
| `AudioContext` / `webkitAudioContext` 兜底 | 保留 | 摩斯播放由按钮点击触发，符合自动播放策略 |
| `.style.*` 赋值（`gridTemplateColumns` / `width` / `position` / `opacity`） | 保留 | 全为非颜色属性 |

**不要**把 `cw-tabs` / `cw-quiz` 套到本课件上：挑战与测验由 `app.js` 自己驱动（提示分级、尝试次数、持久化），套 kit 会与现有脚本争夺同一批 DOM。

## 8. 自检清单

- [ ] 每个 `section.cw-chapter` 有唯一 `id` 与 `data-title`，且 `section` 开闭标签数量相等（缺 `</section>` 会导致章节层层嵌套，表现为章节高度异常增长）
- [ ] 全页只有一个 `<h1>`（`.cw-title`），章节标题是 `h2.cw-chapter__title`
- [ ] 面包屑第一项写分类名「密码学基础」，第二项写「共 N 章」或「实训指导」
- [ ] `index.html` 引 `../../_shared/`，`assets/` 不带 `../`
- [ ] css 中无 `#hex` / `rgb()` / `rgba()` / 渐变 / `backdrop-filter` / `:focus-visible` / `scrollbar-width`
- [ ] js 中无 `Object.hasOwn` / `replaceChildren` / `.at(` / `replaceAll` / `||=` / `??=`
- [ ] 实心填充一律 `--accent-fill` + `--accent-fg`；文字与描边一律 `--accent`
- [ ] 原始 `id` 全部保留（脚本按 id 寻址），挑战/测验/场景数据逐字未改
- [ ] 白昼 + 夜间各看一遍：无白字白底、无亮块、无低对比度说明文字（`--text-faint` 只用于极弱标注）
- [ ] 每个交互点实测一次（密码学基础 12 项清单见 §9）

## 9. 密码学基础的交互验收清单（12 项）

1. 置换/代换对比演示：逐步播放 / 单步 / 重置
2. 凯撒：加密、解密、位移滑块、字母映射表
3. 栅栏：加密、解密、栏数滑块、可视化网格
4. 猪圈：输入转图形、26 字母对照表、符号解码台（点选 / 加空格 / 退格 / 清空）
5. 弗纳姆：文本加密、密文解密、十六进制密钥校验、异或位表
6. 一次一密：两条消息、密钥生成、双密文异或与双明文异或
7. 摩斯：文字转点划、点划转文字、播放 / 暂停 / 继续 / 停止、WPM 与音量、字符同步高亮
8. 侧信道：四步推进与回退、完整文字流程
9. 破译挑战 5 个：参数调节、预览、提示分级、判定、解析、进度汇总
10. 挑战重置弹窗：打开 / 确认 / 取消
11. 现代密码体制：模式切换（机密性 / 签名）、流程分步、混合加密流程
12. 商用算法与自测：4 张算法卡、4 个场景判定、8 题自测（答对/答错反馈、重答、重置）

外加每处「复制结果」按钮的状态反馈。
