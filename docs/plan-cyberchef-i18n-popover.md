# 计划 · CyberChef 悬浮简介与属性漏译修复

> 状态：待批准执行
> 上游计划：`docs/plan-cyberchef-full-i18n.md`（本轮只做其中「属性类漏译 + 506 条操作说明」这条线）
> 反馈来源：操作条目的悬浮简介仍是英文；设置面板 `Please note that these options will persist between sessions.` 仍是英文

## 一、任务摘要

把「鼠标悬停才出现」的那一类英文补齐：操作条目的 popover 简介（506 条操作说明）、tooltip 备份属性、以及设置面板等处的短提示语。目标是这两条反馈指到的位置在中文模式下**看不到英文**，且不改动操作名 / Recipe 序列化 / 现有中文显示机制。

同时把验证方式收窄为「单次页面抽查」——上一轮 spawn headless Chrome 的脚本把命令跑到超时，这次不再走那条路。

## 二、现状分析（均为本轮实测）

### 2.1 悬浮简介的真实载体是 `data-content`，不是 `title`

页面里侧栏第一个操作的真实 DOM：

```html
<li class="operation gs-op-zh" data-toggle="popover" data-placement="right"
    data-content="Base64 is a notation for encoding arbitrary byte data ... &lt;br&gt;&lt;br&gt;
                  This operation encodes raw data into an ASCII Base64 string ...
                  &lt;a href='https://wikipedia.org/wiki/Base64'&gt;Base64&lt;i class='material-icons'&gt;open_in_new&lt;/i&gt;&lt;/a&gt; on Wikipedia"
    data-html="true" data-trigger="hover" title="" data-gs-zh="Base64 编码">
```

- 正文在 **`data-content`**（bootstrap popover，`data-html=true`，内容是操作的 `description`，带 `<br>` / `<code>` / `<hr>` / 外链）
- `title` 是空串，`data-original-title` 也是空串 —— 所以按现有属性表翻译 `title` 永远命不中
- 内容长度可观：506 条 `description`，平均 273 字符

### 2.2 现有引擎为什么一定漏

| 位置 | 现状 | 后果 |
|---|---|---|
| `i18n/i18n.js:20` | `ATTRS = ['title','placeholder','aria-label']` | 没有 `data-content`，popover 简介永不翻译；`data-original-title` 也不在表内 |
| `i18n/i18n.js:17` `EXCLUDE_SEL` | 含 `li.operation` | 操作名的**文本**要保护（双击添加读 textContent），但这条规则把 `li` 上的**属性**一起排除了 |
| `i18n/i18n.js:19` `EXCLUDE_ATTR_SEL` | 同样含 `li.operation` | 属性翻译路径也被挡掉，即便加了 `data-content` 也不会生效 |
| `i18n/zh.json` | `ops` 506 条只有**操作名**，没有 `description` | 简介本身就没有译文可用（grep 确认 `persist between sessions`、`Edit favourites` 均 0 命中） |

### 2.3 设置面板那句为什么漏

DOM 是 `#options-body > p` 的一个纯文本节点（`<p style="font-weight:700">Please note that these options will persist between sessions.</p>`），文本翻译路径完全能覆盖——**纯粹是词典没这条**。同批缺的还有一批属性类短文案（`title` 18 条里缺 10、`data-help` 28 条全缺、`data-help-title` 28 条缺 26）。

### 2.4 已验证可用 / 不可用的手段

- 可用：`browser evaluate` 单次注入读页面（本轮全部实测数据都来自它，秒级返回）
- 不可用（上一轮教训）：`scripts/scan-cyberherf-i18n.mjs` spawn headless Chrome 的路径——系统里没有 `C:\Program Files\Google\Chrome\...`，只有 `%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe`，脚本 180s 等就绪后超时，命令被 Ctrl+C。**本轮不再跑它**

## 三、涉及文件 / 模块

- `resources/03-cryptography/CyberChef/i18n/i18n.js` —— 属性表扩充 + 排除粒度拆分为「文本」与「属性」两套
- `resources/03-cryptography/CyberChef/i18n/zh.json` —— 新增 `desc` 表（506 条操作说明，带 HTML）+ `ui`/`help` 补短文案
- `docs/10-cryptography.md` —— §1.2 补「属性类翻译范围」
- 不改：`assets/`、`modules/`、`index.html`（HTML 里不放译文）、`build/`、`src/`

## 四、分步执行方案

### 步骤 1 · 属性翻译与文本排除解耦（`i18n.js`）

1. `ATTRS` 扩为 `['title', 'placeholder', 'aria-label', 'data-content', 'data-original-title']`。
2. 新增独立的 `EXCLUDE_ATTR_SEL`：从现有集合里**去掉 `li.operation`**，保留 `.cm-editor`、`textarea`、`.material-icons`、`.gs-lang-toggle`、`[contenteditable]`。
   - 理由：`li.operation` 需要保护的只是「操作名文本」，属性（popover 内容）必须能翻译。
3. `data-content` 是 HTML 片段：按**整串精确匹配**查表（词典 key 就是完整 description 原文），命中则整串替换；不做标签内片段拼装，避免破坏 `<br>`/`<code>`/`<hr>`/外链结构。
4. 属性写回后同步一次 `data-original-title`（bootstrap tooltip 会缓存到该属性），避免 hover 时又显示英文。

### 步骤 2 · 词典补短文案

- `Please note that these options will persist between sessions.` → `请注意：这些选项会跨会话保留。`
- 同批补齐 `title` 缺的 10 条、`data-help` 28 条、`data-help-title` 26 条（清单以现有实测为准，逐条入 `help` 表）。
- 术语沿用：`Recipe`=配方、`Bake`=执行、`Operation`=操作。

### 步骤 3 · 506 条操作说明入表（`desc` 表）

- 数据源：`window.app.operations[name].description`（运行时真实值，含 HTML）。
- 分组推进：先 `Default`（高频基础操作）→ `Ciphers`/`Crypto` → `Encodings`/`Hashing`/`Compression` → `Code`/`Forensics`/`Multimedia`/`Networking`/`Utils`/`Flow control`。
- 翻译规则：
  - 只译文字，`<br>`、`<code>`、`<b>`、`<hr>`、`<a href=...>` 结构原样保留；
  - 链接里的品牌名与格式名保留（`Base64 on Wikipedia` → `维基百科：Base64`，URL 不动）；
  - 缩写保留原文（Base64 / AES / MD5 / SHA-256 / Hex / UTF-8 / XOR…）；
  - `e.g.` → `例如`，`Note:` → `注意：`，句末标点用全角。
- 同一份译文同时用于两处显示：popover 的 `data-content`（属性路径）与配方卡片里的说明文本（文本路径）。

### 步骤 4 · 验证（单次抽查，不做全量遍历）

一次 `browser evaluate` 覆盖三点：

1. 侧栏 + 配方卡片抽 10 个操作的 `data-content` 是否已是中文、HTML 结构是否完好；
2. `#options-body` 那句是否中文；
3. 全页面 `data-content` 里「含拉丁字母且不含汉字」的条数（应趋近 0）。

再做一次肉眼确认：hover 一个操作看 popover、打开设置面板。

## 五、验收方式

| 项 | 判据 |
|---|---|
| 悬浮简介 | hover 任意操作，popover 正文为中文，`<br>` 换行与外链仍在 |
| 设置提示语 | 设置面板不再出现 `Please note that these options will persist between sessions.` |
| 属性残留 | 一次 evaluate 的统计里，`data-content` 英文残留 = 0 |
| 功能不回归 | 双击添加操作仍可用；执行按钮仍可点击（bakeClick 兜底路径不受影响） |
| Chrome 80 | 新代码仍是 ES5（无 `?.`、`??`、箭头函数、`let/const` 之外的现代语法——`var` + 函数声明） |

不做的事（避免过度验证）：不跑 506 个操作的全量渲染遍历、不重建 headless 扫描脚本、不做多轮重复截图。

## 六、假设与决策

1. **popover 正文即操作说明**：`data-content` 与 `description` 同源，因此「译 506 条 description」同时解决悬浮简介与配方卡片说明，一份词表两处生效。
2. **只改属性不改内部值**：`data-content`、`title` 是展示用属性，翻译不影响 CyberChef 逻辑；操作内部 `name`、option `value`、`data-toggle` 等一律不动。
3. **文本排除保持现状**：`li.operation` 的**文本**继续排除（双击添加读 textContent 的坑已经踩过），只放开**属性**。
4. **验证收窄**：以单次页面抽查为准，符合「验证到位即可」；不再引入需要 spawn 浏览器的脚本。
5. **范围**：本轮不做参数名（668 个）与选项值（约 250 条）——那是独立一批，若需要可下一轮继续。

## 七、风险点与注意事项

| 风险 | 说明 | 应对 |
|---|---|---|
| popover 内容被缓存 | bootstrap 在首次 show 时读取 `data-content`，若翻译晚于首次 hover 仍显示英文 | 翻译在 `MutationObserver` 首次回调即完成（60ms 合帧），远早于用户 hover；抽查时 hover 后复读一次确认 |
| HTML 属性转义 | `data-content` 内含 `&lt;br&gt;` 转义与单引号 | 词典 key 用**解码后的原文**，写回用 `setAttribute`（浏览器自动转义），不手工拼字符串 |
| `data-original-title` 回写 | tooltip 插件会把 `title` 复制到 `data-original-title`，漏同步就复现英文 | 翻译 `title` 时同步写 `data-original-title` |
| 译文长度 | 中文简介比英文短，popover 宽度由 CSS 控制，一般更宽松 | 抽查时看一次换行是否正常 |
| 词表体积 | +506 条约 6 万字 | 单文件仍是一次请求；gzip 后增量约 40 KB，可接受 |
| 上一轮的卡死 | headless 脚本路径不可用 | 本轮验证一律走 `browser evaluate`，单次调用、秒级返回 |

## 八、参考资料

- 上游计划：`docs/plan-cyberchef-full-i18n.md`（§2.3 五个结构性缺陷、§6.6 文案即逻辑清单）
- 项目规范：`docs/10-cryptography.md`（§1.2 中英双语层的边界）
- 实测依据：本轮 `browser evaluate` 读到的 `li.operation` 属性列表与 `#options-body` DOM
