# 计划 · 组成部件重建练习：验证改为显式按钮

> 状态：已执行（2026-12-08）· 执行记录见文末
> 目标仓库：`C:\Users\赵晨旭\Desktop\GoodStudy`
> 目标课件：`resources/01-computer-basics/computer_components_sorting/`
> 关联：`docs/04-courseware-page.md`、`docs/05-chrome80.md`、`scripts/check-computer-basics.ts`

## 一、任务摘要

**现状**：这个课件的「验证」藏在**三击标题**里 —— 点「待归类模块」这个 `h2` 三下才会判分，界面上没有任何提示，学生基本发现不了。

**目标**：改成显式按钮。点「验证」判分，三击手势删掉。

三条约束：

1. **判分逻辑零改动** —— `checkAnswer()` 的比对规则、错误文案、结果样式全部原样保留；
2. **不新增硬编码色值** —— 该课件在 `check-computer-basics.ts` 的 `STRICT` 名单里，CSS 里出现 `#hex` 直接 ERROR；
3. **Chrome 80 兼容** —— 不加新语法。

## 二、现状分析（均为实测）

### 2.1 验证动作现在怎么触发

`assets/sorting.js:62-88`：给 `.sorting-area h2`（「待归类模块」标题）绑了一个三击计数器：

```js
// 为待归类模块标题添加三击事件监听器来触发检查答案功能
const sortingAreaTitle = document.querySelector('.sorting-area h2');
let clickCount = 0;
let clickTimer;
sortingAreaTitle.addEventListener('click', function() {
    clickCount++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { clickCount = 0; }, 300);
    if (clickCount === 3) {
        clickCount = 0;
        checkAnswer();
        this.style.backgroundColor = '#e3f2fd';   // ← 还会闪一下背景
        setTimeout(() => { this.style.backgroundColor = ''; }, 500);
    }
});
```

三个问题：**discoverability 为零**（没有任何提示）、**300ms 内连点三下**在触控板上很难、**`#e3f2fd` 是硬编码色值**（虽然检查脚本只扫 CSS，但违反令牌约束）。

### 2.2 按钮其实早就写好了，只是被藏起来

`index.html:43`：

```html
<button type="button" class="control-btn check control-btn--primary"
        onclick="checkAnswer()" style="display: none;">
  <i class="cw-icon" data-lucide="CircleCheck" data-lucide-size="14"></i> 检查答案
</button>
```

`onclick="checkAnswer()"` 已经接好，`display: none` 把整个按钮藏掉。**所以这次不需要新建按钮，只要让它露出来**。

### 2.3 样式齐备，CSS 不需要改

| 选择器 | 位置 | 状态 |
|---|---|---|
| `.control-btn` / `:hover` | `sorting.css:50-67` | 已有，令牌驱动 |
| `.control-btn.check` / `:hover` | `sorting.css:73-82` | 已有，`--accent-fill` / `--accent-fg` |
| `.result-message` / `.correct` / `.incorrect` | `sorting.css:247-265` | 已有，`--ok` / `--danger` 令牌 |

CSS 里唯一的 `#3498db` 在第 240 行的注释里（说明历史），不是实际样式。

### 2.4 判分逻辑（不动）

`sorting.js:867-928`：按 `correctHierarchy` 逐个父节点核对子节点，多余/缺失都记进 `errorMessages`，再检查根节点必须是唯一的「计算机系统」，最后按 `isCorrect` 渲染 `.result-message`。

### 2.5 顺带发现的两个既有 bug（都在本次改动触及的代码里）

**bug 1：正确答案时图标不渲染。** `renderIcons()` 那三行缩进看着像在 `if/else` 之后，实际上被夹在 `else` 块**内部**（`sorting.js:923-926`，闭括号在 927 行）——也就是只有答错时才渲染图标，答对时 `<i data-lucide="CircleCheck">` 是个空壳。改成按钮后，这是学生每次答对都会看到的空白。

**bug 2：`check-computer-basics.ts` 的白名单提取有误，当前 33 条 ERROR 全是假阳性。** 第 110 行找的是 `export const ICONS`，而 `src/lib/icons.tsx` 第 16 行的变量叫 `ICON_NAMES` —— `indexOf` 返回 `-1`，`slice(-1, end)` 得到空串，白名单永远是空集，于是**每个** `data-lucide` 都判「不在白名单」。实测：`RefreshCw / CircleCheck / Package / Puzzle` 在 `ICON_NAMES` 里都在（第 22、26 行），也都在 `resources/_shared/icon-fallback.js` 里，图标实际渲染正常。

同一函数还有第二处：白名单是**数组**（`= [ … ];`），它却用 `indexOf('};')` 找结尾。

## 三、涉及文件

| 动作 | 路径 | 改什么 |
|---|---|---|
| 改 | `resources/01-computer-basics/computer_components_sorting/index.html` | 第 43 行：去掉 `style="display: none;"`；文案「检查答案」→「验证」 |
| 改 | `resources/01-computer-basics/computer_components_sorting/assets/sorting.js` | 删 62-88 行三击块；`renderIcons()` 提出 `else` |
| 改（可选） | `scripts/check-computer-basics.ts` | `readIconWhitelist()` 改找 `ICON_NAMES` 与 `];` |
| 新 | `docs/04-courseware-page.md`（追加小节） | 记一条「判分按钮必须显式，不许藏在手势里」 |

不动：`assets/sorting.css`（样式已齐）、`item.json`、`checkAnswer()` 的判分逻辑、`correctHierarchy`、拖拽/连线/删除等全部交互。

## 四、分步执行方案

### 步骤 1 · 让按钮露出来（index.html）

```html
<!-- 改前 -->
<button type="button" class="control-btn check control-btn--primary" onclick="checkAnswer()" style="display: none;">
  <i class="cw-icon" data-lucide="CircleCheck" data-lucide-size="14"></i> 检查答案
</button>

<!-- 改后 -->
<button type="button" class="control-btn check" onclick="checkAnswer()">
  <i class="cw-icon" data-lucide="CircleCheck" data-lucide-size="14"></i> 验证
</button>
```

两点说明：

- **去掉 `control-btn--primary`**：`sorting.css` 里没有这个类（`grep` 无命中），`.control-btn.check` 已经给了实心强调色，留着是无用类；
- **文案用「验证」**：按你的原话。想保留「检查答案」只改这一个词，其余不变。

### 步骤 2 · 删掉三击（sorting.js:62-88）

整段删掉，`#e3f2fd` 那行一起消失。`initDragAndDrop()` 其余逻辑（拖拽绑定、待归类区回拖）一行不动。

删完之后 `.sorting-area h2` 不再有点击行为 —— 这是预期结果，没有别处依赖它。

### 步骤 3 · 修「答对时图标不渲染」（sorting.js:913-928）

把 `renderIcons()` 从 `else` 里提出来，放到 `if/else` 之后：

```js
if (isCorrect) {
    resultMessage.className = 'result-message correct';
    resultMessage.innerHTML = '…';
} else {
    resultMessage.className = 'result-message incorrect';
    resultMessage.innerHTML = `…`;
}

/* 结果文案里带图标，插入 DOM 后渲染一次（正确/错误都要） */
if (window.CoursewareKit && window.CoursewareKit.renderIcons) {
    window.CoursewareKit.renderIcons();
}
```

为什么算在本次范围内：验证按钮的产出就是这段结果提示，答对看不到图标属于「按钮功能不完整」。

### 步骤 4（可选）· 修检查脚本的假阳性

```js
// 改前
const start = src.indexOf('export const ICONS');
const end = src.indexOf('};', start);

// 改后（白名单是 string[] 数组）
const start = src.indexOf('export const ICON_NAMES');
const end = src.indexOf('];', start);
```

改完 33 条 ERROR 应归零（若仍有真阳性会露出真问题）。**这一项不在你的原始需求里**，所以在下面单独问你要不要做。

### 步骤 5 · 验收

见下一节。

## 五、验收方式

### 5.1 浏览器实测（dev server，127.0.0.1:5173）

打开「计算机基础 → 组成部件重建练习」，逐条确认：

| # | 操作 | 期望 |
|---|---|---|
| 1 | 连点「待归类模块」标题三下 | **什么都不发生**（光标也不误触） |
| 2 | 清空状态下直接点「验证」 | 显示红色「归类有错误」+ 具体缺失项（不是空白、不报错） |
| 3 | 拖出完整正确结构后点「验证」 | 显示绿色「恭喜！你的归类完全正确！」，**`CircleCheck` 图标可见** |
| 4 | 故意把「键盘」拖到「输出设备」下再点「验证」 | 红色提示「错误：「输出设备」不应该包含子节点「键盘」」 |
| 5 | 点「重置所有」后再点「验证」 | 结果区回到错误提示（重置会隐藏结果区） |
| 6 | 昼夜两种主题各看一遍按钮与结果区 | 用 `--accent-fill` / `--ok-soft` / `--danger-soft`，无硬编码色 |

### 5.2 静态检查

```bash
bun scripts/check-computer-basics.ts --quiet
```

- 若**不做**步骤 4：基线是 33 条图标 ERROR，要求**本课件仍是那 4 条**（不新增），CSS/JS 禁用特性 0 条；
- 若**做**步骤 4：输出应为 `ERROR 0 条`。

### 5.3 语法/兼容

- `node --check` 过不了（`sorting.js` 是浏览器脚本，无 module 语法）—— 改用浏览器 console 无报错代替；
- 新增代码零新语法（只删代码 + 调缩进），Chrome 80 不受影响。

## 六、假设与决策

| # | 决策 | 依据 |
|---|---|---|
| 1 | 复用现有的隐藏按钮，不新建 | `onclick="checkAnswer()"` 早就接好了，`display:none` 是唯一障碍；新建反而多一套样式 |
| 2 | 按钮文案用「验证」 | 你的原话；现有「检查答案」也在计划里留了一句话改回 |
| 3 | 去掉 `control-btn--primary` | CSS 里没有这个类，无用；`.control-btn.check` 已负责强调色 |
| 4 | 保留图标 `CircleCheck` | 与「重置所有」按钮（`RefreshCw`）视觉一致；该图标在 `ICON_NAMES` 与 fallback 表里都存在，渲染正常 |
| 5 | 判分逻辑一行不改 | `checkAnswer()` 的规则与文案是教学内容，只改触发方式 |
| 6 | 顺手修 `renderIcons` 缩进 | 答对无图标直接影响「点验证 → 看到反馈」这条主路径 |
| 7 | 不动拖拽/连线/双击删除 | 与本次需求无关 |

## 七、风险点与注意事项

1. **三击删掉后标题不再可点**。如果以后有人想找回「隐藏手势」，那是故意的取舍，不是回归 —— 已写进文档。
2. **`onclick` 内联属性**：`resetAll()` / `checkAnswer()` 都是全局函数（`sorting.js` 是普通 script，不是 module），去掉 `display:none` 不影响作用域。
3. **按钮位置**：仍在 `.control-buttons` 里与「重置所有」并排（`display:flex; flex-wrap:wrap`），窄屏会自动换行，不需要额外布局。
4. **`check-computer-basics.ts` 的假阳性不修的话**，以后每次验收都会看到 33 条红字，容易麻木 —— 这是步骤 4 的主要价值。
5. **课件页有 `chapters: auto`**，`item.json` 的章节从 HTML 里读；本次不动 `section.cw-chapter`，侧栏不受影响。

## 八、参考资料

- 触发方式：`resources/01-computer-basics/computer_components_sorting/assets/sorting.js:62-88`
- 判分逻辑：同文件 `:867-928`
- 隐藏按钮：`resources/01-computer-basics/computer_components_sorting/index.html:43`
- 按钮与结果样式：`assets/sorting.css:50-82`、`:247-265`
- 合规检查：`scripts/check-computer-basics.ts:110-120`（`readIconWhitelist`）
- 图标白名单：`src/lib/icons.tsx:16-39`
- 兼容约束：`docs/05-chrome80.md` §2

## 九、执行记录（2026-12-08）

用户确认：执行主方案 + 顺手修 `check-computer-basics.ts` 假阳性；按钮文案保留「验证」。

| 步 | 结果 |
|---|---|
| index.html | 去掉 `display:none` 与 `control-btn--primary`，文案改「验证」；实测按钮 `display:flex`、背景 `rgb(53,119,205)` |
| sorting.js 删三击 | 删掉 27 行（含 `#e3f2fd`）；`clickCount` 已不再存在，三击标题后 `resultMessage` 状态完全不变、无背景闪烁 |
| sorting.js 提 renderIcons | 从 else 内提到 `if/else` 之后；拖满 30 个节点后点验证 → `result-message correct` + `svgCount:1` + `data-icon-done=1` |
| 空状态点验证 | 红色「归类有错误」+「根节点必须是「计算机系统」且只能有一个根节点」 |
| 拖入根节点再验证 | 错误更新为「「计算机系统」缺少子节点「硬件」」（2 条） |
| 重置 | 结果区 `display:none` |
| 昼夜主题 | 结果区底色 `rgb(230,242,234)` ↔ `rgb(34,53,40)`，字色同步切，令牌驱动 |
| 宿主 iframe | 按钮可见、图标 `data-host-icons-done=1`、点验证出红 |
| 检查脚本 | 33 条假阳性 → **ERROR 0 / WARN 5**（`bun scripts/check-computer-basics.ts`，EXIT=0） |
| dist | `npm run build` 通过，两个改动文件与 `resources/` 逐字节一致，`.gz` 重生 |

回滚底本：`.cache/sorting-js-before-verify-button-*.js`（sorting.js 原件），`index.html` 由 edit 工具的哈希备份覆盖。
