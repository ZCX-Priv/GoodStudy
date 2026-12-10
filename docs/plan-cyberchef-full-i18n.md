# 计划 · CyberChef 彻底汉化（全量 i18n，零英文残留）

> 状态：待批准执行
> 目标仓库：`C:\Users\赵晨旭\Desktop\GoodStudy`
> 汉化对象：`resources/03-cryptography/CyberChef/`（官方 v11.7.0 构建产物，506 个操作）

## 一、任务摘要

把已落地的 CyberChef 从「界面外壳部分中文」推进到**全量中文**：操作名、操作说明、参数名、参数提示、下拉选项、状态栏、模态框、上下文帮助（F1）、动态提示与错误信息，全部走 i18n 词典；英文原文保持不动（`data-*` + `::before` / WeakMap 原文缓存），EN/中文可逐字互切；Recipe 保存、分享、执行、搜索行为零改变。

三条硬约束（沿用项目铁律）：

1. **不改 CyberChef 产物逻辑**：不重新打包、不改 `assets/main.js`、不改 `modules/*.js` 里的算法与内部字符串；只动 `i18n/` 与 `index.html` 的引用行。
2. **Chrome 80 / Win7 可运行**：`i18n.js` 必须 ES5（`vite.config.ts` 的 `build.target` 也是 chrome80）。
3. **Recipe 兼容**：任何英文键、option 内部 value、操作内部 name 一律不译，只译「看得见的字」。

## 二、现状分析（本轮实测，非估算）

### 2.1 现有 i18n 层做了什么

| 文件 | 作用 | 关键位置 |
|---|---|---|
| `i18n/i18n.js`（406 行） | 显示层翻译引擎：词典查表 → 文本节点 / 属性替换；WeakMap 存原文，切 EN 逐字还原；MutationObserver 增量翻译；bakeClick 兜底；中文搜索反查 | `:15` `DICT_URL`、`:17` `EXCLUDE_SEL`、`:19` `EXCLUDE_ATTR_SEL`、`:20` `ATTRS`、`:69` `translate()`、`:113` `translateNode`、`:133` `translateAttributes`、`:172` `translateOps`、`:213` `bindBakeFallback`、`:232` `applyAll`、`:272` `startObserver`、`:335` `bindSearch` |
| `i18n/zh.json`（23,988 B） | 词典：`ops` 506 / `ui` 146 / `cats` 18 / `patterns` 6 | `meta.lang=zh`、`meta.target=CyberChef 11.7.0` |
| `i18n/i18n.css` | 语言按钮 + `li.operation.gs-op-zh::before` 译文显示 | — |
| `i18n/theme-bridge.js` | 跟随宿主白昼/黑夜切 CyberChef 主题 | — |
| `i18n/compat.js` | Chrome 80 主线程垫片（`Object.hasOwn` / `replaceAll` / `at`） | — |
| `index.html` | 在 `assets/main.js` 前引 `compat.js`，后引 `i18n.js` / `i18n.css` / `theme-bridge.js` | `<head>` 尾部 |

既有约定写在 `docs/10-cryptography.md` §1.2「中英双语层的边界」：操作名走 `data-gs-zh` + `::before`（因为 `li.operation` 的 `textContent` 被双击添加逻辑读取），bakeClick 读按钮英文文案是唯一被迫碰逻辑的例外。

### 2.2 缺口实测（对 `main.js` 内嵌操作元数据表逐项比对）

`assets/main.js` 内嵌了 `JSON.parse('{"<操作名>":{"module","description","args":[...]}}')` 的完整元数据（506 条），是**权威待译清单**，不需要解析压缩后的类定义。比对结果：

| 类别 | 唯一条目 | 词典已覆盖 | 缺口 | 说明 |
|---|---|---|---|---|
| 操作名 | 506 | 506 | **0** | ✅ 已 100% |
| 分类名 | 18 | 18 | **0** | ✅ |
| 操作说明 `description` | 506（平均 273 字符，含 `<br>`/`<code>`） | 0 | **506** | 显示在配方卡片内，必须译 |
| 参数名 `args[].name` | 677（实例 1294） | 9 | **668** | 高频词：Key×58、Delimiter×40、Input×31、Output×31、IV×29、Mode×27 |
| 参数提示 `args[].hint` | 14 | 0 | **14** | 悬停提示 |
| 下拉选项显示值 `args[].value[]` | 1668（含 A–Z 等噪音） | 部分 | **约 250 条有语义** | 只译显示文本，`value` 不动 |
| `index.html` `data-help-title` | 28 | 2 | **26** | F1 上下文帮助标题 |
| `index.html` `data-help` | 28（长 HTML 片段） | 0 | **28** | 每条 200–1500 字符 |
| `index.html` 其它 `title` | 18 | 8 | **10** | 图标按钮悬停 |
| 动态文案（状态栏/toast/确认框/键位表/错误） | 未枚举 | 未知 | **未知** | 需 DOM 实测清单 |
| CodeMirror 查找替换面板 | 1 处 | 0 | **1** | 被 `EXCLUDE_SEL` 里的 `.cm-editor` 连带排除，Ctrl+F 面板仍是英文 |

合计新增词条约 **1500–1800 条**、中文字数约 **10–12 万字**。这是本次工作量主体。

### 2.3 现有实现的五个结构性缺陷（不改就一定会漏）

1. `EXCLUDE_SEL`（`i18n.js:17`）整体排除 `li.operation` —— 配方卡片里**操作说明就在 `li.operation` 内部**，被连带排除了。这也是「描述 0 覆盖」的直接原因。
2. `ATTRS`（`i18n.js:20`）只有 `title/placeholder/aria-label`，**没有 `data-help` / `data-help-title`** —— 全部 F1 帮助与 26 条帮助标题漏译。
3. `EXCLUDE_SEL` 排除 `.cm-editor` 全树 —— CodeMirror 的查找替换面板（`.cm-search`）在树内，漏译。
4. 词典是**单层扁平查表** —— 参数名大量多义词（`Key` 在 AES 里是「密钥」、在按键类操作里是「按键」；`Input`/`Output` 是同名参数），单一映射必然出现术语错译。
5. **MutationObserver 只监听 `{childList, subtree}`**（`i18n.js:272` 起）—— CyberChef 大量用 `el.textContent = "..."` 改写**已有**文本节点（`#output-loader .loading-msg` 的 `Loading output N`、烘焙状态文字、`data-original-title` 等）。改文本节点不产生 childList 变更，**这些动态文案永远不会被翻译**，且会把已译文本覆盖回英文。

## 三、涉及文件 / 模块

**改造**

- `resources/03-cryptography/CyberChef/i18n/zh.json` —— 词典扩表（主体工作量）
- `resources/03-cryptography/CyberChef/i18n/i18n.js` —— 引擎增强（排除规则、属性集、上下文查词、option 文本）
- `resources/03-cryptography/CyberChef/i18n/i18n.css` —— 仅当需要补 `.gs-op-zh` 同族选择器（配方卡片操作名）
- `resources/03-cryptography/CyberChef/index.html` —— 原则上**不动**（帮助文案进词典，不改 HTML）

**新增**

- `scripts/scan-cyberchef-i18n.mjs` —— 覆盖率扫描器（见 §5.1）
- `docs/10-cryptography.md` §1.2 补一节「全量词表与边界」

**不改**

- `assets/`、`modules/`、`ChefWorker` 等产物（`scripts/downgrade-cyberchef-chrome80.mjs` 的降级结果保持原样）
- `dist/`（`.gitignore` 已忽略，由 `vite build` 从 `resources/` 复制生成，重新构建即同步）
- `build/`、`src/`、`vite.config.ts`

## 四、分步执行方案

### 阶段 0 · 建立度量（先做，否则「零遗漏」无法证明）

1. 写 `scripts/scan-cyberchef-i18n.mjs`：起 dev server（或复用 5173）→ 打开 `http://127.0.0.1:5173/resources/03-cryptography/CyberChef/index.html` → 注入扫描脚本，输出三类清单：
   - **静态区**：顶栏、侧栏、配方空态、输入/输出状态栏、6 个模态框（`Save/Load/Options/Favourites/Support/Confirm`）、help 模态、tab 下拉菜单、CodeMirror 查找面板；
   - **全操作区**：逐个把 506 个操作加入配方面板（渲染参数名、hint、option、说明），收集文本；
   - **动态区**：触发 Bake 成功/失败、Magic、取消、以及故意报错的操作，抓 toast 与错误块。
2. 输出 `英文残留清单.json`（按区域分组、含 `text/selector/是否在词典`），后续每轮翻译后重跑，**残留条数就是进度条**。
3. 同时给词典做「已译但可疑」清单（含英文原词、含全大写缩写、长度异常的条目）。

### 阶段 1 · 引擎增强（一次改到位，避免反复返工）

1. **排除规则改成精确白名单**：不再排除整个 `li.operation`，改为排除「操作名的直系文本节点」（沿用 `data-gs-zh` + `::before`，配方卡片同理），保留卡片内说明与参数可译；数据区仍排除（`.cm-content`、`textarea`、`#input-text`/`#output-text` 内的编辑器、`.material-icons`）。
2. **属性集扩展**：`ATTRS` 增加 `data-help`、`data-help-title`；`data-help` 是 HTML 片段，按「整串精确匹配」替换（不做片段拼接，避免误伤嵌套标签）。
3. **CodeMirror 查找面板**：把 `.cm-search` 相关节点从排除规则里放行。
4. **option 文本**：允许翻译 `<option>` 的文本节点，`value` 属性一律不动（保住 Recipe 序列化）。
5. **上下文查词**：查词顺序改为「操作上下文表 → 全局表 → patterns」，上下文来自参数所在 `li.operation` 的操作名（先探测卡片上是否有 `data-name`，没有则用卡片内操作名文本反查）。
6. **中文搜索反查**扩到参数名与说明（中文输入 → 命中的英文操作名），保持现有 `bindSearch` 语义。
7. **观察器补齐 `characterData`**：`MutationObserver` 增加 `characterData: true`（配合 `applying` 标志防回环），否则 CyberChef 用 `textContent =` 写入的动态文案既不会翻译、还会把译好的文本覆盖回英文。
8. 全程 ES5；`WeakMap` 原文缓存与 EN 逐字还原机制不动；`bindBakeFallback` 不动。

### 阶段 2 · 界面外壳与帮助文案

- `index.html` 的 28 条 `data-help` + 26 条 `data-help-title` + 10 条 `title` 全部入表（`help` 表）。
- 6 个模态框、状态栏、键位表、确认框、toast、错误提示入表（`ui` + `errors` 表），清空 §5.1 的「动态区」清单。
- 术语沿用现有已译条目，避免 506 条操作名返工：`Recipe`=配方、`Bake`=执行、`Operation`=操作、`Input`=输入、`Output`=输出。

### 阶段 3 · 参数名与选项

- 668 个参数名分批入表（`args` 表），高频词先做：Key/Delimiter/Input/Output/IV/Mode/Input format/Rounds/Output format/Alphabet/Padding/Size/Algorithm/Display total/Amount/Sample delimiter。
- 多义词按操作上下文分别登记（`AES Encrypt.Key`=密钥、`Bit shift.Key`=位移量等），实测再定。
- 约 250 条有语义的 option 显示值入表（`argValues` 表）：`Space`=空格、`Comma`=逗号、`Line feed`=换行(Line feed)、`CRLF`=CRLF、`Hex`=Hex、`Raw`=Raw。技术名词保留原文。

### 阶段 4 · 506 条操作说明

- 按 `module` 分组（`Default` / `Ciphers` / `Crypto` / `Encodings` / `Hashing` / `Compression` / `Code` / `Forensics` / `Multimedia` / `Networking` / `Utils` / `Flow control` 等）逐组翻译，`<br>`、`<code>`、`<b>` 等标签原样保留，只译文字与 `e.g.` 之类的引导词。
- 建立术语表并复用（digest=摘要、decode=解码、ciphertext=密文、padding=填充、endianness=字节序、rounds=轮数、salt=盐、IV=初始向量）。
- 每完成一组跑一次扫描器，核对残留与错译。

### 阶段 5 · 收尾与回归

- 扫描器残留 = 0（白名单条目除外，见 §6）。
- 功能回归清单一次跑完（见 §5.2）。
- Chrome 80 验证：`i18n.js` 语法审计 + 页面在 80 内核下无报错。
- 体积与首屏：词典 gzip 后体积、`applyAll` 单次耗时、首屏 TTI 与改造前对比。

## 五、验收方式

### 5.1 覆盖率（工程验证，可执行）

`node scripts/scan-cyberchef-i18n.mjs` 输出必须满足：

- `静态区` 英文残留 = 0
- `全操作区`：506 个操作的「名称 / 说明 / 参数名 / hint / option 显示文本」英文残留 = 0
- `动态区`：Bake、取消、Magic、错误、toast、键位表英文残留 = 0
- 白名单（§6.3）之外的残留任何一条都算未完成

### 5.2 功能回归（行为验证，必须全绿）

| 项 | 判据 |
|---|---|
| 双击添加操作 | 中文模式下双击侧栏任意操作，操作进入配方 |
| 拖拽 | 侧栏拖到配方区、配方内排序、拖出删除 |
| 执行 | 点「执行！」出结果；执行中点击可取消（bakeClick 兜底路径） |
| 自动执行 | 改输入/配方自动重算 |
| 保存 / 载入配方 | Chef 格式、Clean JSON、Compact JSON、深链、localStorage 全通 |
| 深链 | 用官方英文 `#recipe=...` 打开中文界面，结果与英文模式一致 |
| 搜索 | 中文搜「Base64 编码」「分隔符」有结果；英文搜 `Base64` 结果不变 |
| Magic / 断点 / 多输入标签页 | 与改造前一致 |
| 语言切换 | 切 EN 后逐字还原成英文；刷新保持选择；首次访问按 `navigator.language` 选默认（中文浏览器进中文） |
| 动态文案 | 执行一次、取消一次、切输入标签、改编码后，状态栏/加载提示/toast 仍是中文（验证 `characterData` 监听真的生效） |

### 5.3 兼容与性能

- Chrome 80：`i18n.js` 无 `??`/`?.`/`replaceAll`/`Object.hasOwn` 裸调用；页面加载无 `Unexpected token`
- 体积：`zh.json` gzip ≤ 150 KB（预估 60–110 KB），首屏 TTI 退化 ≤ 100 ms（3G 不算，按本地实测）

## 六、假设与决策（执行前需确认的已列在 §7）

### 6.1 技术路线：继续走显示层 i18n（不改产物）

依据：既有 `docs/10-cryptography.md` §1.2 与 `docs/plan-cyberchef-offline-i18n.md` 的既定决策；改压缩产物等于赌命（`Serialise` 事故已证明后果不可见）。代价是 canvas 类文本无法覆盖（见 §6.3）。

### 6.2 词表组织：单文件分表

`zh.json` 内部拆 `meta / ui / cats / ops / args / argsCtx / argValues / desc / help / errors / patterns` 十一个表，文件仍单请求（用户对「资源只加载一次」敏感），体积涨到 300–450 KB（gzip 后约 60–110 KB）。不拆多文件，避免多请求与加载时序复杂化。

### 6.3 翻译边界（白名单，不译）

- 算法 / 协议 / 格式缩写：`Base64`、`AES`、`RSA`、`MD5`、`SHA-256`、`XOR`、`UTF-8`、`Hex`、`JSON`、`XML`、`CSV`、`URL`、`IPv6` 等
- 用户数据：输入/输出内容、配方名、文件路径
- 对内标识：操作内部 `name`、option 的 `value`、`data-*` 属性值、CSS 类名、正则
- 第三方商标与链接文本中的品牌名（`GitHub`、`Wikipedia`、`GCHQ`）
- **canvas 图表内的轴标签**（ECharts 渲染到 canvas，DOM 翻译层无法触达）——如实标注为已知边界；若必须覆盖，需要另案改 `modules/Charts.js` 的图表配置，风险与收益需单独评估

### 6.4 语言切换：保留按钮，默认跟随浏览器

默认语言按 `navigator.language` 判定（以 `zh` 开头 → 中文，否则英文）；用户手动切换后写 localStorage，**以用户选择优先**。顶栏按钮保留，可逐字切回英文并还原（排错与对照官方文档需要）。不做「纯中文删掉英文」的破坏性改造。

### 6.5 术语表

沿用已译条目：`Recipe`=配方、`Bake`=执行、`Operation`=操作、`Ingredients`=参数、`Magic`=智能识别。新增统一：`Delimiter`=分隔符、`Padding`=填充、`Rounds`=轮数、`Salt`=盐值、`IV`=初始向量、`endianness`=字节序、`digest`=摘要、`hexdump`=十六进制转储。

### 6.6 逻辑依赖界面文案的位置（全量普查结果，逐条守住）

CyberChef 多处**拿显示文本当逻辑依据**——这是「翻译把功能搞挂」的唯一来源，也是你提到的那类坑。本轮对 `assets/main.js` 做全量普查（`textContent|innerText` 参与比较 / 与界面字面量比较 / `.name` 比较 / `<option>.text` 读取），命中如下：

| # | 位置 | 代码行为 | 翻错后的后果 | 处置 |
|---|---|---|---|---|
| 1 | `Controls.bakeClick`（≈9,688,168 B） | `btn.textContent.indexOf("Bake")>0 ? bakeAll() : indexOf("Cancel")>0 && cancelBake()` | 按钮变「执行！/取消」后两分支都进不去，点了没反应 | 已有 `bindBakeFallback`（`i18n.js:213`）兜底，**保持不动**；「执行/取消」列为回归必测 |
| 2 | `li.operation` 文本 | 双击添加、拖拽入配方按元素文本识别操作 | 替换 textContent 后加不进配方 | 操作名走 `data-gs-zh` + `::before`，原文不动（现状已如此，扩展时不得改成替换文本） |
| 3 | Favourites 分类 | `categories.filter(e => e.name === "Favourites")` | 译了内部 name → 收藏夹整块失效 | 只译显示层，内部 `name` 一律不动 |
| 4 | `#hide-icon` / `.hide-args-icon` | 读 `hide-args` 属性，并写 `children[0].innerText` 的图标字 | 图标字被译成中文 → 图标消失 | `.material-icons` 继续在排除表内 |
| 5 | `dropdownToggleClick` | 把下拉项 `t.textContent` 写进按钮 | 按钮显示中文（可接受，不参与判断） | 允许译 |
| 6 | `this.label === "Output"` | 输出面板状态栏判断 | 译 DOM 文本无影响（值来自构造参数） | 不动内部值 |
| 7 | `<option>` 选中值 | 全部读 `value` 属性；`.options[].text` / `selectedOptions` 读取**普查 0 命中** | 若误改 `value` → Recipe URL 与 `.chef` 立刻不兼容 | 只改文本节点，代码层禁止写 `option.value` |

执行纪律：每新增一类翻译点（新属性、新选择器、新区域）后，先跑 §5.2 全回归再继续下一批；不攒到最后一起验。

## 七、风险点与注意事项

| 风险 | 说明 | 应对 |
|---|---|---|
| 改到逻辑依赖的文本 | 历史上 `li.operation.textContent` 被打穿导致双击添加失效；`bakeClick` 读 `Bake`/`Cancel` | 操作名一律 `::before` 方案；新增翻译点先跑 §5.2 回归 |
| 参数名多义词错译 | `Key`、`Input`、`Output`、`Mode` 等 20+ 个高频词跨语境含义不同 | 上下文表优先；抽样人工复核高频操作（AES/RSA/HTTP/正则/流程控制） |
| option 值误改 | 若翻译误改 `value` 属性，Recipe URL 与 `.chef` 文件立刻不兼容 | 只改文本节点，代码层面禁止写 `option.value`；回归含深链往返 |
| 词典体积 / 首屏 | 10 万字词表解析与首次遍历 | 单请求 + `cache:'no-cache'`；按需延迟（首次只译可视区，其余靠 MutationObserver）；实测 TTI |
| MutationObserver 抖动 | 配方卡片多、翻译遍历全量 DOM | 保留 60 ms 合帧；只处理新增子树 |
| Chrome 80 语法 | 新代码引入现代语法 | 全程 ES5；改完跑语法审计 |
| `dist/` 不同步 | 交付物是 `dist/`，本次只改 `resources/` | 交付前 `npm run build` 重建，抽查 `dist/` 内 i18n 文件已更新 |
| 工作量大且易「看起来完成」 | 1500+ 条目靠人眼核对必漏 | 一切以扫描器清单为准，不靠抽看 |
| 动态文案覆盖回英文 | CyberChef 用 `textContent =` 写状态提示，不产生 childList 变更 | 观察器补 `characterData`，并在首次翻译后重跑一次扫描器（带交互）确认无回退 |

## 八、参考资料

- 官方仓库：https://github.com/gchq/CyberChef
- 社区汉化版（v11.7.0 基线，方法论与术语约定可参考）：https://github.com/AnyaWantsStars/CyberChef_zh-cn
  - 可直接借鉴的结论：「只译用户可见文案；保留算法与协议缩写；`argSelector` 的 `name` 可汉化但 `value` 必须原样；不译对象键、选项值、内部比较串」
  - 它也承认「少量可见文本可能仍为英文」——我们这次用扫描器把「少量」压到 0 并留证
- 项目内文档：`docs/10-cryptography.md`（§1.1 Chrome 80 降级、§1.2 双语层边界）、`docs/plan-cyberchef-offline-i18n.md`（i18n 初版决策）、`docs/05-chrome60.md`
- 相关脚本：`scripts/downgrade-cyberchef-chrome80.mjs`（产物降级，本次不改其产出）
