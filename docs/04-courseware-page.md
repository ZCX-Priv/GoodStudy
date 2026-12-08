# 04 · 课件页组织与新增课件

> 一个课件 = **一个 HTML 文件 + 一个 assets 目录**。章节都在这个 HTML 里，侧栏的子目录由扫描器从 HTML 自动读出。
> 本文定义目录约定、`item.json` 契约、章节标记规范与跳转机制。

## 1. 目录约定

```
resources/<分类>/<课件>/
├─ item.json            课件元数据 + 章节来源声明
├─ index.html           唯一页面，内含全部 section.cw-chapter
└─ assets/
   ├─ <课件>.css        本课件特有的可视化组件样式
   ├─ <课件>.js         本课件特有的交互与数据
   └─ img/              图片（外置，不内联 base64）
```

共享资产在 `resources/_shared/`（下划线开头，扫描器跳过，不会变成分类）：

| 文件 | 作用 |
|---|---|
| `courseware-kit.css` | 令牌 + 页壳 + 通用组件 + 章节样式 |
| `courseware-kit.js` | 主题双向同步、章节定位、图标渲染、灯箱、测验、翻牌、拖拽 |
| `theme-boot.js` | 首屏同步写 `data-theme`，避免夜间闪白 |

**相对路径**（写错就白屏，且 dev 不报 404）：

| 页面位置 | 引用共享资产 | 引用本课件资产 |
|---|---|---|
| `index.html`（课件根） | `../../_shared/…` | `assets/…` |

> 早期版本把章节拆成 `pages/*.html`，现在已合并回单文件；若在旧文档或旧脚本里看到 `pages/` 与 `../../../_shared/`，那是过时写法。

**HTML 属性改了还不够：JS 里的路径常量也要跟着改。**
`assets/<课件>.js` 里常见 `var IMG = 'assets/img/';` 这类常量，它相对的是**页面**而不是 js 文件。
页面从 `pages/` 搬到课件根时，`'../assets/img/'` 必须改成 `'assets/img/'`。

> 事故记录：合并时只重写了 HTML 的 `src`/`href`，漏掉 `history.js` 里的 `'../assets/img/'`，导致四代演进 4 张 + 机器类型图鉴 6 张图失效。
> 更麻烦的是 dev 服务器会把不存在的路径 fallback 成 `index.html` 并返回 **200**，只看状态码完全看不出问题——校验资源必须同时比对 **content-type**（见 `scripts/check-assets.mjs`）。

## 2. `item.json` 契约

```json
{
  "name": "计算机发展史",
  "description": "四代技术演进与三条分类主线",
  "icon": "History",
  "order": 1,
  "main": "index.html",
  "chapters": "auto"
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `name` | 是 | 侧栏卡片标题、标签标题 |
| `description` | 否 | 副标题 |
| `icon` | 否 | 图标白名单名（`src/lib/icons.tsx`），缺省 `file-text` |
| `order` | 否 | 同级排序 |
| `url` | 否 | 远程地址，优先于本地页面；已本地化的课件不要保留 |
| `main` | 否 | 课件唯一页面，缺省 `index.html` |
| `chapters` | 否 | `"auto"` = 扫描 `main` 指向的 HTML，**自动读出章节**作为侧栏子目录 |
| `children` | 否 | 手写子目录，**优先级高于 `chapters: "auto"`**，用于需要人工指定顺序/命名/分组的场合 |

规则：

1. `chapters: "auto"` 时章节数 **≥ 2 才挂子目录**；只有一章就不显示箭头（例如重建练习）。
2. 手写 `children` 里每个节点要有 `entry`（独立页面）或 `anchor`（单文件章节锚点）；两者都没有则必须是纯分组（有 `children`）。
3. 扫描时校验 `entry` / `main` 指向的文件是否存在，缺失则节点变灰不可点。
4. `slug`（= 章节 id）**一经发布不要改**：参与锚点跳转、标签归属与展开态存储。

## 3. 章节标记（单文件的契约核心）

```html
<section class="cw-chapter" id="eras" data-title="技术代际：四代演进" data-desc="核心电子器件的变化">
  <span class="cw-chapter__index">第 2 章 / 共 10 章</span>
  <h2 class="cw-chapter__title">技术代际：真正按“核心电子器件”演进</h2>
  <p class="cw-chapter__desc">点击四代卡片，观察核心器件与集成方式的变化。</p>
  <div class="cw-chapter__body">
    …正文…
  </div>
</section>
```

解析规则（构建期由 `build/resources-plugin.ts` 执行）：

| 项 | 规则 |
|---|---|
| 选择器 | `section.cw-chapter` |
| slug / 锚点 | `id`，**必须有，全文件唯一**；重复会被检测并报错 |
| 侧栏名称 | `data-title` → 缺省取 `.cw-chapter__title` → 再缺省用 `id` |
| 侧栏描述 | `data-desc`（可选） |
| 顺序 | DOM 顺序 |
| 排除 | 加 `data-chapter="skip"` 的 section 不生成节点（**当前实现未生效**，见 §3.1） |

**为什么要从 HTML 读而不是在 JSON 里手写**：章节是页面的一部分，标题改了侧栏就该跟着改；写两遍必然漂移。

### 3.1 已知实现缺陷（别依赖）

`build/resources-plugin.ts` 里排除章节的判定写作 `(tag.match(/data-chapter="skip"/) || [])[1] !== undefined`，`[1]` 对非全局正则永远是 `undefined`，所以 **`data-chapter="skip"` 永远不会生效**。目前不要用这个属性；确实要排除的 section 就别加 `cw-chapter` 类。

## 4. 跳转机制（两条通道，互为兜底）

| 场景 | 机制 |
|---|---|
| 首次打开定位到某章 | `iframe.src = index.html#anchor`，浏览器原生定位 |
| 标签已打开、切到另一章 | `postMessage({ type: 'goodstudy-goto', anchor })` → 课件内 `scrollIntoView` + 1.4s 高亮 |
| iframe 还在加载 | 宿主记下待定位锚点，`onLoad` 后补发一次 |
| 直接打开 `file://` | 原生锚点仍可用 |

**标签语义**：一个课件只占一个标签（tab id = 课件 id）。点不同章节不会新增标签，只会滚动定位。点课件卡片 = 展开子目录 + 打开第一节。

### 4.1 滚动指示（侧栏跟着页面走）

滚动到某一章时，侧栏对应节点要点亮，用户才知道"我停在哪"。

| 环节 | 实现 |
|---|---|
| 课件内 | `KitSpy`（`courseware-kit.js`）用 `IntersectionObserver` 观察 `.cw-chapter`，取**最靠上的可见章节**作为当前章节 |
| 上报 | 值变化时才 `postMessage({ type: 'goodstudy-chapter', anchor })`，避免长页滚动把宿主刷爆 |
| 宿主 | 用 `event.source` 反查 `iframe[data-tab-id]`，维护 `tabId → anchor`（每个标签各记各的） |
| 视觉 | 节点加 `.card--current`：浅色底 + 加粗 + 左侧 4px 竖条，与 `.card--open`（整个课件打开）区分 |
| 跳转时序 | `KitNav.goto` 先 `reportNow` 目标章节，再静音 520ms，防止途经的中间章节把指示带跑 |

配套的坑：iframe 用 `display: none` 隐藏时，**内部滚动位置会被重置为 0**，切回标签就回到页首。所以 `.stage__frame` 用的是 `visibility: hidden`，滚动位置与指示才能一起保留。

## 5. 当前课件

| 课件 | 文件 | 章节数 | 子目录 | 形态 |
|---|---|---|---|---|
| 计算机发展史 | `computerhistory/index.html` | 10 | 一级（自动） | 教学页 |
| 计算机组成部件 | `computer_components/index.html` | 13 | 一级（自动，含支线与术语两章） | 教学页 |
| 组成部件重建练习 | `computer_components_sorting/index.html` | 1 | 无（单章不挂子目录） | 教学页 |
| ASCII 字符集 | `ascii/index.html` | 5 | 一级（自动） | 教学页 |
| Windows 文件系统 | `filesystem/index.html` | 10 | 一级（自动） | 教学页 |
| 数制 | `numberbase/index.html` | 6 | 一级（自动） | 教学页 |
| 窗口 | `gui/index.html` | 3 | 一级（自动） | 教学页 |
| HexView 文件查看器 | `bytecode/index.html` | — | 无 | 应用型（全屏） |
| 命令行模拟练习 | `cmdweb/index.html` | — | 无 | 应用型（全屏） |
| 打字小达人 | `keyboard/index.html` | — | 无 | 应用型（全屏） |
| Markdown 编辑器 | `mdeditor/index.html` | — | 无 | 应用型（全屏） |
| 计算机硬件 | （远程 `url`） | — | 无 | 未迁移 |
| 结构化数据介绍 | `07-data-analysis/structuredataintro/index.html` | 6 | 一级（自动） | 教学页 |
| 关联合并介绍 | `07-data-analysis/datajoin/index.html` | 7 | 一级（自动） | 教学页 |
| 关联合并演示 | `07-data-analysis/datajoinprac/index.html` | 1 | 无（单章不挂子目录） | 工具页（宽版） |
| VLOOKUP 函数用法 | `07-data-analysis/vlookup/index.html` | 4 | 一级（自动） | 教学页（含演示） |
| 案例练习 | `07-data-analysis/dataanalysis/index.html` | 1 | 无（单章不挂子目录） | 工作台（宽版） |

> **判分按钮**：`computer_components_sorting` 的「验证」是显式按钮（`.control-btn.check` → `checkAnswer()`），点一次判分并渲染结果区图标。它原本把同一个 `checkAnswer()` 藏在「待归类模块」标题的三击里，无任何提示，2026-12 改成按钮并把三击删掉。

### 5.1 网络安全（16 页，2026-12 迁移）

| 课件 | 文件 | 章节数 | 子目录 | 形态 |
|---|---|---|---|---|
| 网络安全概述 | `06-cybersec/cyberSecurityIntro/index.html` | 5 | 一级（自动） | 教学页 |
| 主机渗透原理 | `06-cybersec/msf/index.html` | 4 | 一级（自动） | 教学页（含仿真） |
| 网络协议栈 | `06-cybersec/tcpip/index.html` | 1 | 无 | 仿真页（全屏） |
| 业务逻辑篡改 | `06-cybersec/price/index.html` | 1 | 无 | 仿真页（全屏，三栏） |
| SQL 注入 | `06-cybersec/sqli/index.html` | 1 | 无 | 仿真页（全屏） |
| XSS | `06-cybersec/xss/index.html` | 1 | 无 | 仿真页（全屏，双栏） |
| 目录遍历 | `06-cybersec/path-traversal/index.html` | 1 | 无 | 仿真页（全屏） |
| WiFi 安全 | `06-cybersec/wifi/index.html` | 1 | 无 | 仿真页（全屏，双栏） |
| 蜜罐 | `06-cybersec/honeypot/index.html` | 1 | 无 | 仿真页（全屏，双栏） |
| 提示词注入 | `06-cybersec/Jailbreak/index.html` | 1 | 无 | 仿真页（全屏，双栏） |
| 网络攻防概念详解 | `06-cybersec/cyberconcept/index.html` | 1 | 无（内部 3 个 tab） | 教学页（选项卡） |
| 攻防演练 | `06-cybersec/cyber/index.html` | 1 | 无 | 仿真页（全屏，拓扑画布） |
| APT | `06-cybersec/apt/index.html` | 1 | 无 | 仿真页（全屏，两阶段推进） |
| 攻防策略演练 | `06-cybersec/cyberResponse/index.html` | 1 | 无（内部 4 个分页 + 弹窗） | 题库页 |
| 工控安全 | `06-cybersec/ics-intro/index.html` | 1 | 无 | 仿真页（全屏，双栏） |
| 工控模拟 | `06-cybersec/ics/index.html` | 1 | 无 | 仿真页（全屏，HMI 面板） |

**仿真页**（上表 13 页）：实体是「一块面板 + 一个状态机」，正文往往只有一两百字。它们用 `body.cw cw-app` 拿令牌与全屏壳，**不套** `.cw-page` 与 `cw-chapter`——切章会切断状态与几何计算。组件用法见 `03-components.md` §21–§26，旧写法对照见 `06-migration.md` §6，批量验收用 `bun scripts/check-cybersec.ts`。

**教学页 vs 应用型**：教学页按 `cw-chapter` 拆章、套 `.cw-page` 页壳；应用型是工具与游戏，用 `body.cw cw-app` 拿令牌但不套 1080px 容器，章节数 1、不挂子目录（见 `01-tokens.md` §12.2）。

> 第三种形态「宽版长页」：`07-data-analysis` 的工具页与工作台（关联合并演示、案例练习）既要保持长页阅读与章节锚点，又要放下并排表格和画布。它们仍套 `.cw-page`，只在本课件 css 里把 `max-width` 放宽到 1180 / 1440px（见 `09-data-analysis.md` §5），**不改共享 kit**，也不套 `cw-app`——`cw-app` 是 100vh 全屏壳，装不下「案例浏览器 + 分析目标 + 工作区」这种纵向结构。

### 5.2 恶意代码分析（10 页，2026-12 迁移）

| 课件 | 文件 | 章节数 | 子目录 | 形态 |
|---|---|---|---|---|
| PE 格式 | `05-malware/PEformat/index.html` | 1 | 无 | 全屏工具（双列：结构树 + 详情） |
| PE 文件查看器 | `05-malware/PE-analyzer/index.html` | 1 | 无 | 全屏工具（上传 + 结构树 + hex 视口） |
| 时间戳转换器 | `05-malware/timestamp/index.html` | 1 | 无 | 全屏工具（单卡片转换器） |
| CheatEngine 入门 | `05-malware/ce-intro/index.html` | 1 | 无 | 全屏幻灯片（7 屏翻页） |
| CE 内存搜索与修改实训 | `05-malware/cepractice/index.html` | 12 | 一级（自动） | 指导书长页 |
| 动态内存分配 | `05-malware/dynamicallocation/index.html` | 2 | 一级（自动） | 宽版长页（1180px，四块实验台） |
| DLL 与 EXE | `05-malware/dll-explained/index.html` | 6 | 一级（自动，沿用原 id `s-*`） | 教学长页 |
| 动态基础技术实训 | `05-malware/dynamicbasic/index.html` | 13 | 一级（自动） | 指导书长页（44 图） |
| 动态高级技术实训 | `05-malware/dynamicadvanced/index.html` | 13 | 一级（自动） | 指导书长页（32 图） |
| 静态高级技术实训 | `05-malware/staticadvanced/index.html` | 12 | 一级（自动） | 指导书长页（11 图） |

批次专属规范见 `10-malware.md`：四页指导书的批量构建脚本（`scripts/build-guide-pages.ts`）、旧模板映射、emoji 映射、`ce-intro` 的 Tailwind 重写说明、保真度验证结果。批量验收用 `bun scripts/check-malware.ts`（比网络安全那批多两项：本地图片存在性、`item.json` 去 `url`）。

## 6. 类名策略

| 场景 | 规则 |
|---|---|
| 新写页面 | 只用 `cw-` 组件（见 `03-components.md`） |
| 迁移既有页面 | 允许保留原短类名（`.lesson` `.card` `.tree-node` `.vn-box` …），但样式必须重写为令牌驱动 |

原站三套课件合计 130+ 处硬编码深色值，直接换变量救不回来；迁移时重写 `assets/<课件>.css`，并给旧变量名留一个别名区（`.lesson { --muted: var(--text-dim); … }`）接住 HTML 里残留的内联样式。

## 7. 新增一个课件的标准动作

1. 建 `resources/<分类>/<课件>/`，写 `item.json`（`main: "index.html"` + `chapters: "auto"`）。
2. `index.html` 按 `02-layout.md` 的页壳写，正文按章节切 `section.cw-chapter`（每章一个 `id`）。
3. 特有样式写进 `assets/<课件>.css`；交互写进 `assets/<课件>.js`。
4. 图标用 `<i class="cw-icon" data-lucide="Name" data-lucide-size="16"></i>`，**不要用 emoji**。
5. dev 里点一遍：卡片展开、每章能跳、白昼/夜间都读得清。

## 8. 从官网扒课件

```bash
bun scripts/extract-courseware.ts computerhistory resources/01-computer-basics/computerhistory
```

产物：`.cache/originals/<slug>.html`（原始存档，唯一回滚底本）、`.cache/inspect/<slug>.plain.html`（图片换成 `@@IMGn@@` 占位）、`assets/img/<slug>-NN.<ext>`。

拆章/合并脚本见 `scripts/build-*.ts`、`scripts/merge-courseware-pages.ts`，核心是「正文原样搬运 + 换页壳 + 换图片路径」，**不做文字改写**。

## 9. 自检

- [ ] 每个 `section.cw-chapter` 都有唯一的 `id`
- [ ] `id` 与 `data-title` 齐全，侧栏能正确显示
- [ ] `index.html` 用 `../../_shared/`，`assets/` 不带 `../`
- [ ] 页面只有一个 `<h1>`（课件名），章节标题是 `h2.cw-chapter__title`
- [ ] 本课件 CSS 无写死色值（令牌定义除外）
- [ ] 没有 emoji（彩色符号），图标走 `data-lucide`
- [ ] **判定类交互（判分 / 校验 / 提交）有可见按钮**，不藏在隐藏手势、双击或快捷键里（`computer_components_sorting` 曾用「三击标题」触发判分，学生根本发现不了）
- [ ] 白昼/夜间各开一次
