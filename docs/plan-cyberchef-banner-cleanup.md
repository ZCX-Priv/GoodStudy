# 计划 · CyberChef 顶栏清理（去绿底/分割线 + 删下载与构建时间及其逻辑）

> 状态：待批准执行
> 目标：`resources/03-cryptography/CyberChef/`
> 前置事实全部来自本轮只读勘察（index.html / assets/main.css / assets/main.js 实读）

## 一、任务摘要

把 CyberChef 顶部横幅（`#banner`）的**浅绿色底**与**底部 1px 分割线**去掉，保持其它布局不变；同时**删除「下载 CyberChef」入口（含弹窗）**与**「最近构建：X 小时前」及生成它的 JS 逻辑**。右上角的「选项」「关于/支持」保留。

## 二、现状分析（实测）

### 2.1 顶栏 DOM 结构（index.html，第 3951 字节起）

```html
<div id=banner class=row>
  <div class=col style="text-align:left;padding-left:10px">
    <a href=# data-toggle=modal data-target=#download-modal data-help-title="Downloading CyberChef" data-help="…">Download CyberChef <i class=material-icons>file_download</i></a>
  </div>
  <div class=col-md-6 id=notice-wrapper>
    <span id=notice>
      <script>…IE 检测（Trident 时写 notice 并 alert）…</script>
      <noscript>JavaScript is not enabled. Good luck.</noscript>
    </span>
  </div>
  <div class=col style="text-align:right;padding-right:0">
    <a href=# id=options …>Options <i>settings</i></a>
    <a href=# id=support data-toggle=modal data-target=#support-modal …>About / Support <i>help</i></a>
  </div>
</div>
```

### 2.2 绿底与分割线的来源（assets/main.css）

```css
#banner {
  position: absolute; height: 30px; width: 100%; line-height: 30px;
  border-bottom: 1px solid #ddd;
  border-bottom: 1px solid var(--primary-border-colour);   /* ← 分割线 */
  color: #468847; color: var(--banner-font-colour);
  background-color: #dff0d8;
  background-color: var(--banner-bg-colour);               /* ← 绿色底 */
  margin: 0;
}
```

主题里 `--banner-bg-colour` 分别是 `#dff0d8`（classic）/ `#252525`（dark）/ `maroon`（geocities）/ `var(--base03)`（solarized），共 6 处定义。

**关键约束**：`#workspace-wrapper { position: absolute; top: 30px; }` —— 工作区靠 banner 的 30px 高度定位。所以**只能把背景与边框去掉，不能删元素、不能改高度**，否则整个工作区上移压住顶栏。

### 2.3 构建时间的 JS 逻辑（assets/main.js）

```js
var o = `<a href='https://github.com/gchq/CyberChef/blob/master/CHANGELOG.md'>Last build: ${r…} ago</a>`;
"" !== window.compileMessage && (o += " - " + window.compileMessage);
var i = document.getElementById("notice");
i.innerHTML = o, i.setAttribute("title", …), i.setAttribute("data-help-title", "Last build"), i.setAttribute("data-help", "This live version of CyberChef is updated whenever new commits are added to the master branch…");
```

其中 `o` 前面的若干行是 moment 式的「多久以前」递减计算（纯计算，无副作用）。

### 2.4 引用统计（决定能不能直接删）

| 目标 | main.js 引用次数 | 结论 |
|---|---|---|
| `download-modal` | **0** | 整个 modal 可直接删 |
| `getElementById("notice")` | **1**（就是上面那段） | 元素不能直接删，否则 `i.innerHTML` 抛错会连带初始化失败 |
| `"banner"` | 0 | 无脚本依赖 |
| `DOWNLOAD_HASH_PLACEHOLDER` | 1（就在 `#download-modal` 里） | 随 modal 删除一并消失 |

## 三、涉及文件

- `resources/03-cryptography/CyberChef/index.html` —— 删下载列、删 `#download-modal`、清空 `#notice` 里的 IE 检测脚本
- `resources/03-cryptography/CyberChef/i18n/i18n.css` —— 追加 `#banner` 覆盖规则（该文件在 `main.css` 之后加载，能覆盖）
- `resources/03-cryptography/CyberChef/assets/main.js` —— 把「Last build」模板串改成空串
- 备份：`.cache/cyberchef-backup/main.js`（验证通过后删除）

## 四、分步执行方案

### S1 · 顶栏视觉

在 `i18n/i18n.css` 末尾追加：

```css
/* 顶栏：去掉绿色底与底部行分割线；高度必须保留（#workspace-wrapper 依赖 top:30px） */
#banner { background-color: transparent; border-bottom: 0; }
```

**为什么用覆盖而不是改变量**：`#banner` 有 6 套主题变量，改规则一处覆盖全部主题，且以后换主题也不会把绿底带回来。

### S2 · 删「下载 CyberChef」入口

删除 `#banner` 第一个 `<div class=col …>` 整块（含 `data-help` 长属性）。
**为什么整块删**：只剩 `<a>` 的话会出现空列占位，删整列后右侧「选项/关于」仍靠右（`text-align:right` + flex 拉伸）。

### S3 · 删下载弹窗

删除 `<div class="modal fade" id=download-modal …>` 到对应 `</div></div></div>` 整块。
**依据**：`main.js` 对 `download-modal` 零引用，删除无副作用；弹窗里残留的 `DOWNLOAD_HASH_PLACEHOLDER` 也随之消失。

### S4 · 删构建时间（展示层）

`#notice` 里只留一个空 `<span id="notice"></span>`：删掉内联 IE 检测 `<script>` 与 `<noscript>`。
**为什么保留这个空元素**：`main.js` 里有唯一一次 `document.getElementById("notice")`，元素不存在会抛 `TypeError` 并可能中断初始化（本项目已有「一个顶层调用崩会连带全部交互失效」的先例）。

### S5 · 删构建时间（逻辑层）

把 `main.js` 里的

```js
var o=`<a href='https://github.com/gchq/CyberChef/blob/master/CHANGELOG.md'>Last build: ${…} ago</a>`;""!==window.compileMessage&&(o+=" - "+window.compileMessage);
```

替换为 `var o="";`，保留其后的 `var i=document.getElementById("notice"); i.innerHTML=o, …`（写入空串，`#notice` 恒为空）。

**为什么只替换这一句**：它是自包含赋值，边界清晰（起点 `var o=` + 终点 `window.compileMessage);`），改完 `Last build` 链接不再生成、`#notice` 不再有内容；上游那段「多久以前」的递减计算保留——删它要切更长的压缩代码，风险与收益不成比例，且它无副作用。

### S6 · 验证（一次）

## 五、验收方式

1. **改动前备份** `main.js` 到 `.cache/cyberchef-backup/`，替换后比对文件长度变化（预期 -200 字符以内）。
2. 浏览器打开 `http://127.0.0.1:5173/resources/03-cryptography/CyberChef/index.html`（一次），检查：
   - 顶栏无绿色底、无底部横线；`#workspace-wrapper` 上边缘仍在 30px 处（不压顶栏）
   - 左上无「下载 CyberChef」；中间无「最近构建：…」；右上「选项」「关于/支持」仍在
   - 操作列表 506 项正常、中文显示正常、语言切换按钮仍在
   - 输入 hello + 双击 To Base64 → 输出 `aGVsbG8=`（确认改 bundle 没打断功能）
   - 控制台无新增报错
3. `npx tsc --noEmit` 通过（本改动不涉及项目源码，跑一次确认没连带破坏）。

## 六、假设与决策

| 决策 | 依据 |
|---|---|
| 保留 `#banner` 的 30px 高度，只去背景与边框 | `#workspace-wrapper { top: 30px }` 硬依赖 |
| 删除整个 `#download-modal` | `main.js` 零引用，且弹窗内容全是「如何下载/网络行为说明」 |
| 保留空 `<span id="notice">` | JS 唯一引用点，删了会崩 |
| main.js 只改一句赋值，不整段重写 | 压缩代码大面积改动的收益低、风险高 |
| 不删 `--banner-*` 变量定义 | 变量仍在别处（`#banner a`/`color`）使用，删了会掉色 |
| 中间列宽度保留 | 空列不显示任何内容；删列会连带 JS 引用崩溃，视觉无收益 |
| 「关于/支持」里的版本信息不动 | 用户只要求删下载与构建时间 |

## 七、风险点与注意事项

1. **改 `main.js` 是唯一有风险的步骤**：必须精确替换、先备份；若替换后页面白屏，立刻从备份还原（`.cache/cyberchef-backup/main.js`）。
2. **不要动 `index.html` 的 `<head>` 注入**（preload / i18n 引导 / theme-bridge），它们与本次改动无关。
3. **`#banner` 是 `position:absolute`**：去背景后它下面的 `body` 背景会透出来；classic 主题是白、dark 主题是深灰，两种主题下都要看一眼。
4. **删除 modal 时注意 div 配对**：`#download-modal` 内有多层 `modal-dialog / modal-content / modal-body`，需按整块起止精确切，避免留下半个 `</div>`。
5. 另一个 Agent 可能在并行改构建脚本，本次只碰上述 3 个文件，不涉及 `build/`、`src/`。
6. 验证只做一次；不做多轮重复回归。

## 八、参考资料

- 顶栏样式：`resources/03-cryptography/CyberChef/assets/main.css`（`#banner` 规则段）
- 顶栏结构：`resources/03-cryptography/CyberChef/index.html:3951` 起
- 构建时间逻辑：`resources/03-cryptography/CyberChef/assets/main.js`（`Last build: ${` 锚点）
- 上次落地方案：`docs/plan-cyberchef-offline-i18n.md`
