# 计划 · CyberChef v11.7.0 落地离线版 + 中英双语 + 性能收敛

> 状态：待批准执行
> 目标仓库：`C:\Users\赵晨旭\Desktop\GoodStudy`

## 一、任务摘要

把当前只是一条外链（`https://cmd.goodstudy.fun/CyberChef_v11.5.0/`）的 CyberChef 条目，替换为 **官方最新版 v11.7.0 的本地离线构建**；在其之上加一层**中英双语 i18n**（默认中文，顶栏切换，记 localStorage）；在不削减功能的前提下把体积与首屏做到最省；最后把课件与设计稿上指向 CyberChef 的链接统一换成新地址。

三条硬约束：

1. **Chrome 80 / Win7 可运行**（项目第一铁律，见 `docs/05-chrome60.md`）；
2. **功能无误**：不删任何操作模块（含 OCR），不改 bundle 内任何逻辑；
3. **不碰基础设施**：`build/`、`src/`、`vite.config.ts` 一律不动（另一 Agent 正在并行做性能优化，避免撞车）。

## 二、现状分析（均为本轮实测）

### 2.1 项目侧

| 事实 | 证据 |
|---|---|
| CyberChef 条目只有 `item.json`，无任何本地文件 | `resources/03-cryptography/CyberChef_v11.5.0/` 下仅 1 个文件 |
| 该条目靠外链打开 | `item.json` 第 6 行 `"url": "https://cmd.goodstudy.fun/CyberChef_v11.5.0/"` |
| 外链优先级高于本地 index.html | `build/resources-plugin.ts:169`（`resolveItemSrc`）与 `src/lib/resources.ts:169` |
| 侧栏 slug 即目录名，参与 URL 与标签 id | `build/resources-plugin.ts:215`、`src/lib/resources.ts:69-70` |
| scaffold 脚本里硬编码了旧 slug | `scripts/scaffold-resources.ts:66` |
| 设计稿里另有一处硬编码外链 | `redesign/skins/skin-daynight.html:212` |
| cryptoprac 课件明确说明"本页不内嵌 CyberChef" | `resources/03-cryptography/cryptoprac/assets/cryptoprac.js:5-8`、`index.html:50-53` |
| 宿主主题协议：`{type:'goodstudy-theme', theme:'light'\|'dark'}` | `src/App.tsx:46`、`src/components/ContentStage.tsx:50`；回传为 `goodstudy-theme-change`（`_shared/courseware-kit.js:38`） |
| 宿主会把整个 `resources/` 复制进 `dist/` | `build/resources-plugin.ts:333-338` |

### 2.2 CyberChef v11.7.0 实测数据（只读探测 GitHub release zip 中央目录得到）

- 版本：**v11.7.0**，发布于 2026-12-07（今天），资产 `CyberChef_2380912b…zip`，83,523,631 B
- 解压后 **79.6 MB / 139 条目**，无外层版本目录；**zip 内没有 `index.html`**，只有 `index.html.br` / `index.html.gz`
- `CyberChef_v11.7.0.html` 与 `index.html.br` 解压结果**同为 74,981 字节且内容相同**（薄入口，引用 `assets/main.js`）→ 可直接拿它当 `index.html`，无需 brotli 解压
- 体积构成：`modules/` 41.85 MB、`assets/` 19.22 MB（其中 `assets/tesseract/` 18.02 MB）、`.gz`+`.br` 预压缩副本合计 **31.8 MB**、`assets/main.js` 13.06 MB（gzip 后 3.81 MB）、`assets/main.css` 0.63 MB
- `assets/tesseract/*` 在 `main.js` 里**零引用**（按需加载），保留不拖首屏
- 官方 `browserslist: ["Chrome >= 50", "Firefox >= 38"]`，构建内含 core-js；`Object.hasOwn` 的 22 处命中全部是 `Object.hasOwn || function(...)` 的**特性检测垫片** → Chrome 80 会走 fallback，不是裸调用
- **没有官方 i18n**：`main.js` 内 `i18n` 命中 0 次，界面与操作名全是硬编码英文
- `index.html` 里有 38 个 `<button>`、32 个 `<label>`、49 处 `title=`，末尾含一个指向 release zip 的 **Download ZIP 死链**
- 页面无 `rel=preload` 提示；脚本为 `<script defer src=assets/main.js>`

### 2.3 由此确定的三条技术路线

1. **落地**：用 `CyberChef_v11.7.0.html` 作为 `index.html`，其余按原样保留，删掉 `.gz/.br`（本地静态服务不做内容协商，31.8 MB 是纯冗余）。
2. **i18n**：不改 bundle（改压缩产物等于赌命），改为**运行时 DOM 翻译层** + 外置字典。操作名在 UI 上全部是文本节点，翻译显示层不影响内部 `name`，recipe 保存/分享/执行零风险。
3. **性能**：只做静态层（删冗余、加 preload、i18n 异步空闲执行），不动 vite 插件与服务器。

## 三、涉及文件 / 模块

**新增目录**（约 47.8 MB）

```
resources/03-cryptography/CyberChef/
  item.json                 { name:"CyberChef", description:"离线加解密与编码工具箱", icon:"FlaskConical", order:4, main:"index.html" }
  index.html                由 CyberChef_v11.7.0.html 改名 + 三处注入（见 S3）
  assets/  modules/  images/  LICENSE  CHANGELOG.md   官方产物原样（删除 .gz/.br）
  i18n/zh.json              词条字典（chrome ~200 条 + 操作名 ~500 条）
  i18n/i18n.js              运行时翻译层（纯 ES5）
  i18n/theme-bridge.js      主题桥接（监听 goodstudy-theme）
```

**修改**

- `resources/03-cryptography/cryptoprac/index.html` —— 头部加一个「打开 CyberChef」按钮（复用已有 `.cw-btn cw-btn--primary`，无新增色值）
- `redesign/skins/skin-daynight.html:212` —— 外链改本地相对路径
- `scripts/scaffold-resources.ts:66` —— slug 同步为 `CyberChef`

**删除**（进回收站，已获确认）

- `resources/03-cryptography/CyberChef_v11.5.0/`（仅含 1 个 `item.json`）

## 四、分步执行方案

### S1 · 落地官方构建

下载 release zip → 解压到 `resources/03-cryptography/CyberChef/` → 用 `CyberChef_v11.7.0.html` 生成 `index.html`（同内容改名）→ 保留 `LICENSE` / `CHANGELOG.md`（Apache-2.0 合规，版权声明不能删）。
**为什么**：zip 内无 `index.html`，不处理会 404；单文件 HTML 只有 75 KB，改名最省事。

### S2 · 裁剪冗余

删除全部 `*.gz` / `*.br`（139 条目中约 60 个副本）→ 79.6 MB 降到 **58.4 MB**（实测：`eng.traineddata.gz` 10.4 MB 是 OCR 语言数据、不是预压缩副本，必须保留）。
**为什么**：这两个副本是给支持 `gzip_static`/`brotli_static` 的服务器准备的，本项目 dev 与 dist 都由 `resources-plugin` 直接 `fs.createReadStream` 发送，永远用不上；留着既占磁盘又拖慢每次 build 的 `fs.cpSync`。
**保留**：`*.LICENSE.txt`（Terser 生成，几 KB，许可证要求）。

### S3 · 入口页三处注入

1. `<link rel="preload" as="script" href="assets/main.js">` + `as="style"` 的 `main.css`（脚本是 `defer`，preload 让下载与 HTML 解析并行，本地也要几十毫秒）；
2. **整段删除** Download ZIP 弹窗元素（用户明确要求连元素一起删，不留死链）；
3. `<head>` 末尾注入 `i18n/i18n.js`（`defer`）与 `i18n/theme-bridge.js`（`defer`），语言预置在 `<html data-lang>` 之前由一段 3 行内联脚本读取 localStorage 完成，避免中文首屏闪英文。
**为什么**：首屏闪英文再翻译是最刺眼的体验缺陷，必须前置标记。

### S4 · 词条采集（事实源 = 运行时 DOM）

起 `npm run dev`，用浏览器打开本地 `CyberChef/index.html`：展开全部分类，抓取 `.op-list` 内**全部操作名**（预期 ~500），再抓界面 chrome（菜单/按钮/面板标题/设置项/关于弹窗）。
**为什么**：`main.js` 是压缩产物，正则提取 1166 个 `name:"…"` 里混着图标名、参数名，**从压缩代码里猜词条必错**；以真实渲染出来的 DOM 为唯一清单，才能保证「词典键 == 界面原文」。

### S5 · 生成 `i18n/zh.json`

结构：

```json
{ "app":   { "Load file": "载入文件", "Bake": "执行" },
  "ops":   { "To Base64": "Base64 编码", "XOR Brute Force": "异或暴力破解" },
  "desc":  {},
  "patterns": [ { "re": "^Baked in ([0-9.]+) ms$", "zh": "烘焙耗时 $1 ms" } ] }
```

操作名按业界惯例译（`From/To Base64` → `Base64 解码/编码`；`Encrypt/Decrypt` → `加密/解密`），同名操作保持词根一致；带变量的动态文案走 `patterns` 正则兜底。
**为什么**：op 原文必须逐字一致才能命中；动态文案（耗时、字符数）必须走模板，写死就永远命不中。

### S6 · 实现 `i18n/i18n.js`（本任务唯一有复杂度的地方）

- **纯 ES5**：`var` / `function`，不用 `replaceAll`、`Array.prototype.at`、`Object.hasOwn`、`??=`（`docs/05-chrome60.md:27-32`）；
- **白名单翻译**：只处理 `#operations`、`#recipe`、`.menu`、`.modal`、`.title`、`.subtitle` 等 UI 容器，**跳过** CodeMirror 输入/输出区（`#input`、`#output`、`.cm-editor`），避免把用户数据当文案翻；
- **原文缓存**：替换前把原文本挂在元素属性上，切回英文时还原，不依赖二次反查；
- **时机**：`window.load` → `requestIdleCallback`（Chrome 80 支持；无则 `setTimeout`），不阻塞首屏；`MutationObserver` 接管后续动态渲染（菜谱增删、搜索过滤、弹窗）；
- **切换 UI**：顶栏注入 `EN / 中文` 胶囊按钮，写 `localStorage['goodstudy-cyberchef-lang']`，切换即重译（不重载，recipe 不丢）；
- **中文搜索适配**：中文模式下监听 `#search`，输入为中文且能唯一反查到某操作时，把输入替换成它的英文名并触发原搜索事件——内部 `name` 不变，搜索逻辑零改动。
**为什么**：CyberChef 没有 i18n hook，DOM 层是唯一风险可控的接入点；白名单 + 跳过编辑器是"不误翻用户数据"的关键。

### S7 · 主题桥接 `i18n/theme-bridge.js`

监听 `{type:'goodstudy-theme', theme}`（协议见 `src/App.tsx:46`），映射到 CyberChef 自己的主题类（先 grep `assets/main.css` 确认暗色类名，默认 `:root` 的 className 即主题值）并同步 `localStorage.options.theme`；切换后通知宿主保持状态。
**为什么**：宿主每次 iframe load 都会推一次主题，桥接后工具页与课件配色一致；不改 CyberChef 设置面板逻辑。

### S8 · 宿主侧链接替换

1. 新建 `CyberChef/item.json`（`main:"index.html"`、无 `url`）——**不写 `url` 是离线化的关键**，写了就还是走外链；
2. 删 `CyberChef_v11.5.0/`，同步改 `scripts/scaffold-resources.ts:66` 的 slug（否则下次 `npm run scaffold` 会把旧目录重建回来）；
3. `redesign/skins/skin-daynight.html:212` 外链 → `../../../resources/03-cryptography/CyberChef/index.html`（该文件在 `redesign/skins/` 下，按层级取相对路径，执行时以实际路径校验为准）；
4. `cryptoprac/index.html` 在 `.cw-lead` 之后加：

```html
<p class="cp-launch"><a class="cw-btn cw-btn--primary" href="../CyberChef/index.html" target="_blank" rel="noopener">打开 CyberChef 实训工具</a></p>
```

**文案不动**：cryptoprac 正文里"基于 CyberChef v11.5.0 修改构建"等描述属于教学资产，按项目铁律一字不改；仅新增按钮。

### S9 · 收口验证（每项只做一次，不做重复回归）

见下节。

## 五、验收方式

**工程**

- `npx tsc --noEmit` 通过、`npm run build` 通过；
- 新增的 `i18n/i18n.js`、`i18n/theme-bridge.js`、`index.html` 注入片段不含 `||=` / `??=` / `.at(` / `replaceAll(` / `Object.hasOwn`（官方 bundle 不扫——已证实是 core-js 垫片）。

**功能**（一次跑通即可，不重复）

1. 打开本地 CyberChef：**默认中文**，顶栏显示切换胶囊；
2. Recipe 跑两条：`To Base64`（编码）与 `SM4 Encrypt`（cryptoprac 实训用到的操作），中文/英文两种显示模式下输出一致；
3. 操作搜索：中文模式输入「异或」→ 列到 XOR 相关操作；
4. 切 EN → 界面回英文；切回中文 → 不回退成半中半英；刷新后语言保持；
5. 宿主切黑夜 → CyberChef 变深色（一次截图取证）。

**链接**

- 侧栏点 CyberChef 开的是 `resources/03-cryptography/CyberChef/index.html`（不再出现 `cmd.goodstudy.fun`）；
- cryptoprac 新按钮可跳转；
- About 弹窗里已无 Download ZIP 元素。

**体积**

`CyberChef/` 落在 58–59 MB 区间（79.6 MB − 21.4 MB 实测可删冗余）。

## 六、决策与假设

| 决策 | 依据 |
|---|---|
| 用 v11.7.0（今天刚发布） | 用户要求"最新版"，GitHub release API 实测 |
| 目录 slug 固定为 `CyberChef`（不带版本） | 用户选择；升级只换文件，标签/历史 id 不漂移 |
| 不删 OCR（tesseract 18 MB） | 用户选择；且 `main.js` 零引用，按需加载不拖首屏 |
| i18n 用 DOM 层而非 fork 重构建 | 重构建要装 80+ devDeps、跑 grunt，且每次升级重做；DOM 层可逆、不碰逻辑 |
| i18n 覆盖 chrome + 操作名，不含操作描述 | 用户选择（`ui_ops`） |
| 不动 `build/` 与 `src/` | 用户明确"先别动，另一个 Agent 在并行优化性能" |
| 删旧 `CyberChef_v11.5.0/` 目录 | 用户选择 |
| 官方 bundle 不再重压缩 | 本地磁盘读取 + Chrome 解析是瓶颈，重压缩只省磁盘不省时间，且改动产物风险高 |

## 七、风险点与注意事项

1. **并行 Agent 冲突**：另一 Agent 正在优化性能。本轮只写 `resources/03-cryptography/CyberChef/**`、`cryptoprac/index.html`、`redesign/skins/skin-daynight.html`、`scripts/scaffold-resources.ts`；动手前逐个文件重读最新内容，不整文件覆盖。
2. **大目录写入耗时**：47 MB / 约 100 个文件落地，用一次解压 + 一次批删，不逐文件操作。
3. **DOM 翻译的漏译**：运行时拼接的文案（"Baked in 12 ms"）必须靠 `patterns` 正则；漏译时保持英文原样，**不报错、不白屏**（设计上失败即退化）。
4. **主题桥接可能不完美**：CodeMirror 编辑器配色由 CyberChef 自查 localStorage 决定，纯类名切换若有残留，退路是"写 localStorage + 提示刷新"，不做死循环重载。
5. **翻译质量**：~500 条操作名必须与 DOM 原文逐字对应；翻译按术语表统一（`Base64 编码/解码`、`AES 加密/解密`、`哈希`、`压缩`…），生成后随机抽 20 条对照界面复核，不做逐条人工全审（避免过度验证）。
6. **删除目录不可逆**：`CyberChef_v11.5.0/` 走回收站（`delete` 默认 `trash=true`），可还原。
7. **`.gitignore` 未忽略大目录**：47 MB 会进版本库。本轮不擅自改 `.gitignore`（属基础设施与另一 Agent 领域）；若需要请另行明示。
8. **不新增任何硬编码色值**：注入的切换按钮与 cryptoprac 按钮一律复用现有 `.cw-btn` 令牌样式。

## 八、参考资料

- CyberChef v11.7.0 release（本轮实测来源）：`https://github.com/gchq/CyberChef/releases/tag/v11.7.0`
- CyberChef 源码 package.json（browserslist `Chrome >= 50`）：`https://raw.githubusercontent.com/gchq/CyberChef/v11.7.0/package.json`
- 项目 Chrome 80 约束：`docs/05-chrome60.md`
- 设计系统执行手册：`docs/skill/design-system/SKILL.md`
- resources 目录契约：`resources/README.md`
- 组件类名：`docs/03-components.md`
