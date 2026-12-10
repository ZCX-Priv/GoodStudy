// 终端 UI 交互 + 关卡状态机 + 树形目录
// 对应 Unity 项目 TerminalManager.cs（终端回显/滚动/输入）与 DescriptionManager.cs（关卡推进）
//
// 终端采用与真实 cmd.exe 一致的流式交互：
// 提示符 + 可编辑区都在输出流内，回车后该行定格为历史，下方再生成新的提示符行

(function () {
    'use strict';

    // ---------- 状态 ----------
    var state = {
        mode: 'level',              // 'level' 关卡模式 | 'free' 自由练习
        stepIndex: 0                // 当前关卡序号（对应 C# m_intCurrentStepListIndex）
    };

    var interpreter = new CmdInterpreter(FILESYSTEM);
    var history = [];               // 输入历史（↑/↓ 键切换）
    var historyPos = 0;             // 0..history.length，=length 时空输入
    var advancing = false;          // 通关动画期间暂不重复弹提示
    var tabState = null;            // Tab补全状态：{ original, start, candidates, idx }

    // ---------- DOM ----------
    var $ = function (id) { return document.getElementById(id); };
    var outputEl = $('terminalOutput');
    var guideTextEl = $('guideText');
    var stepBadgeEl = $('stepBadge');
    var progressFillEl = $('progressFill');
    var passToastEl = $('passToast');
    var finalOverlayEl = $('finalOverlay');
    var showHeaderToggleEl = $('showHeaderToggle');

    var currentEditEl = null;       // 当前行可编辑元素
    var currentPathEl = null;       // 当前行提示符元素

    // 动态插入的 lucide 图标必须显式触发渲染，否则只会留下空的 <i>
    function renderKitIcons() {
        if (window.CoursewareKit && window.CoursewareKit.renderIcons) {
            window.CoursewareKit.renderIcons();
        }
    }

    function getShowHeader() {
        return showHeaderToggleEl.checked;
    }

    // ---------- 可拖动分栏 ----------
    // 四栏宽度可由用户拖动分隔条调整；终端栏宽度 = 总宽 - 其余三栏 - 分隔条
    var HANDLE_W = 6;
    var mainEl = $('mainGrid');
    var HANDLE_COUNT = 3;
    var MIN_W = [240, 360, 160, 280];     // 指引 / 终端 / 缩进树 / 层级树 的最小宽度
    var DEFAULT_W = [320, 0, 240, 470];   // 终端宽度按剩余空间计算，存0占位
    var LS_KEY = 'cmdsim.colwidths';

    var colWidths = loadColWidths();

    function loadColWidths() {
        var widths = DEFAULT_W.slice();
        try {
            var saved = JSON.parse(localStorage.getItem(LS_KEY));
            if (Array.isArray(saved) && saved.length === 4 &&
                saved.every(function (w, i) { return w >= MIN_W[i]; })) {
                widths = saved;
            }
        } catch (e) { /* 忽略损坏的存档 */ }

        // 按当前窗口校准：三栏之和超出可分配空间时，从右往左收缩（修复旧版膨胀存档）
        var avail = mainEl.clientWidth - HANDLE_W * HANDLE_COUNT - MIN_W[1];
        var sum = widths[0] + widths[2] + widths[3];
        if (sum > avail) {
            widths[3] = Math.max(MIN_W[3], widths[3] - (sum - avail));
            if (widths[0] + widths[2] + widths[3] > avail) {
                widths[2] = Math.max(MIN_W[2], avail - widths[0] - widths[3]);
            }
        }
        return widths;
    }

    function saveColWidths() {
        try {
            localStorage.setItem(LS_KEY, JSON.stringify(colWidths));
        } catch (e) { /* localStorage 不可用时忽略 */ }
    }

    function applyLayout() {
        // "当前目录"小测或"目录内容"测验期间右侧两棵树隐藏，布局退化为 指引|终端 两栏
        if (quizGuideActive() || dirQuizOpen) {
            mainEl.style.gridTemplateColumns = colWidths[0] + 'px ' + HANDLE_W + 'px 1fr';
            updateCursor();
            return;
        }
        var total = mainEl.clientWidth;
        var fixed = HANDLE_W * HANDLE_COUNT + colWidths[0] + colWidths[2] + colWidths[3];
        var term = total - fixed;
        // 终端到达最小宽度后不再压缩，整体交给 main 的 overflow 处理
        mainEl.style.gridTemplateColumns =
            colWidths[0] + 'px ' + HANDLE_W + 'px ' +
            Math.max(term, MIN_W[1]) + 'px ' + HANDLE_W + 'px ' +
            colWidths[2] + 'px ' + HANDLE_W + 'px ' + colWidths[3] + 'px';
        updateCursor();
    }

    // 拖动第 i 条分隔条时，第 i 栏的可调范围（保证终端不小于 MIN_W[1]）
    function widthBounds(i) {
        var total = mainEl.clientWidth;
        var fixed = HANDLE_W * HANDLE_COUNT + MIN_W[1];
        if (i === 0) {
            // 调指引栏：其余两树不变
            return { min: MIN_W[0], max: total - fixed - colWidths[2] - colWidths[3] };
        }
        // 调缩进树（终端变宽/变窄）：层级树不变
        return { min: MIN_W[2], max: total - fixed - colWidths[0] - colWidths[3] };
    }

    var dragIdx = -1;

    Array.prototype.forEach.call(document.querySelectorAll('.col-handle'), function (handle) {
        var idx = parseInt(handle.getAttribute('data-handle'), 10);

        handle.addEventListener('mousedown', function (e) {
            dragIdx = idx;
            handle.classList.add('dragging');
            document.body.classList.add('column-resizing');
            e.preventDefault();
        });

        // 双击复位该分隔条相邻两栏的默认宽度
        handle.addEventListener('dblclick', function () {
            if (idx === 0) colWidths[0] = DEFAULT_W[0];
            else if (idx === 1) colWidths[2] = DEFAULT_W[2];
            else colWidths[3] = DEFAULT_W[3];
            applyLayout();
            saveColWidths();
        });
    });

    document.addEventListener('mousemove', function (e) {
        if (dragIdx < 0) return;
        var dx = e.movementX;
        if (dragIdx === 0) {
            // 指引栏变宽 → 终端变窄
            colWidths[0] = clampWidth(colWidths[0] + dx, widthBounds(0));
        } else if (dragIdx === 1) {
            // 终端变宽 → 缩进树变窄
            colWidths[2] = clampWidth(colWidths[2] - dx, widthBounds(1));
        } else {
            // 缩进树与层级树互相转移：两者之和保持不变，终端宽度不受影响
            var sum23 = colWidths[2] + colWidths[3];
            colWidths[3] = Math.min(Math.max(colWidths[3] - dx, MIN_W[3]), sum23 - MIN_W[2]);
            // 缩进树承接差额，天然落在自己的范围内
            colWidths[2] = sum23 - colWidths[3];
        }
        applyLayout();
    });

    document.addEventListener('mouseup', function () {
        if (dragIdx < 0) return;
        dragIdx = -1;
        document.querySelectorAll('.col-handle.dragging').forEach(function (h) {
            h.classList.remove('dragging');
        });
        document.body.classList.remove('column-resizing');
        saveColWidths();
        updateCursor();
    });

    function clampWidth(w, bounds) {
        return Math.min(Math.max(w, bounds.min), Math.max(bounds.min, bounds.max));
    }

    window.addEventListener('resize', applyLayout);

    // ---------- 流式终端输入行 ----------
    function createPromptLine() {
        var line = document.createElement('div');
        line.className = 'term-input-line';

        currentPathEl = document.createElement('span');
        currentPathEl.className = 'echo-path';
        currentPathEl.textContent = interpreter.currentDir.path + '>';

        currentEditEl = document.createElement('span');
        currentEditEl.className = 'term-input-edit';
        currentEditEl.contentEditable = 'true';
        currentEditEl.spellcheck = false;
        currentEditEl.addEventListener('keydown', onInputKeydown);
        currentEditEl.addEventListener('paste', onInputPaste);
        currentEditEl.addEventListener('input', function () {
            tabState = null; // 输入变化后补全循环状态失效
            updateCursor();
        });
        currentEditEl.addEventListener('keyup', updateCursor);
        currentEditEl.addEventListener('focus', updateCursor);
        currentEditEl.addEventListener('click', updateCursor);

        line.appendChild(currentPathEl);
        line.appendChild(currentEditEl);
        outputEl.appendChild(line);
        applyInputLock(); // needHeader 关卡未勾选时锁定输入
        updateCursor();
    }

    // 回车后：把当前输入行定格为历史回显行
    function freezePromptLine(userInput) {
        var line = currentEditEl.parentElement;
        line.classList.remove('term-input-line');
        line.classList.add('term-echo');
        line.textContent = '';
        var pathSpan = document.createElement('span');
        pathSpan.className = 'echo-path';
        pathSpan.textContent = currentPathEl.textContent;
        line.appendChild(pathSpan);
        line.appendChild(document.createTextNode(userInput));
        currentEditEl = null;
        currentPathEl = null;
        updateCursor();
    }

    // 把光标定位到 el 内容的末尾
    // 注意：必须定位到"最后一个文本节点的末尾"，而不是元素节点的边界——
    // Chromium 对元素边界上的折叠选区不产生 client rect，会让块状光标错误地回退到行首
    function placeCaretEnd(el) {
        el.focus();
        var sel = window.getSelection();
        var range = document.createRange();
        var last = el.lastChild;
        if (last && last.nodeType === 3) {
            // 文本节点内：offset = 文本长度，与浏览器原生打字后的选区状态一致
            range.setStart(last, last.length);
            range.collapse(true);
        } else {
            range.selectNodeContents(el);
            range.collapse(false);
        }
        sel.removeAllRanges();
        sel.addRange(range);
        updateCursor();
        // 异步再补一次，防止事件处理收尾时的选区重置
        setTimeout(function () {
            if (document.activeElement !== el) el.focus();
            placeCaretEndSync(sel, el);
            updateCursor();
        }, 0);
    }

    function placeCaretEndSync(sel, el) {
        var range = document.createRange();
        var last = el.lastChild;
        if (last && last.nodeType === 3) {
            range.setStart(last, last.length);
            range.collapse(true);
        } else {
            range.selectNodeContents(el);
            range.collapse(false);
        }
        sel.removeAllRanges();
        sel.addRange(range);
    }

    function focusInput() {
        if (currentEditEl && currentEditEl.getAttribute('contenteditable') !== 'false') {
            placeCaretEnd(currentEditEl);
        }
    }

    // ---------- 闪动块状光标 ----------
    // 用一个绝对定位的块元素模拟 cmd.exe 的闪动光标，实时跟随插入符位置
    var cursorEl = document.createElement('span');
    cursorEl.id = 'terminalCursor';
    cursorEl.classList.add('hidden');
    outputEl.appendChild(cursorEl);

    function updateCursor() {
        // 输入被锁定（needHeader 关卡引导中）时光标一并隐藏
        if (!currentEditEl || currentEditEl.getAttribute('contenteditable') === 'false') {
            cursorEl.classList.add('hidden');
            return;
        }

        var rect = null;
        var sel = window.getSelection();

        // 光标在当前输入行内：定位到插入符处
        if (sel && sel.rangeCount > 0 && currentEditEl.contains(sel.anchorNode)) {
            var range = sel.getRangeAt(0).cloneRange();
            range.collapse(true);
            var rects = range.getClientRects();
            if (rects.length > 0) {
                rect = rects[0];
            }
        }

        // 兜底：未聚焦/取不到矩形时，定位到输入行文本末尾
        // （优先用最后一个文本节点的末尾；元素边界上的折叠选区在 Chromium 中没有 client rect）
        if (!rect) {
            var endRange = document.createRange();
            var lastNode = currentEditEl.lastChild;
            if (lastNode && lastNode.nodeType === 3) {
                endRange.setStart(lastNode, lastNode.length);
                endRange.collapse(true);
            } else {
                endRange.selectNodeContents(currentEditEl);
                endRange.collapse(false);
            }
            var endRects = endRange.getClientRects();
            rect = endRects.length > 0 ? endRects[0] : currentEditEl.getBoundingClientRect();
        }

        var box = outputEl.getBoundingClientRect();
        var left = rect.left - box.left + outputEl.scrollLeft;
        var top = rect.top - box.top + outputEl.scrollTop;
        var height = rect.height || 20;

        // 输入行在视口外时隐藏，避免光标悬在滚动区可见范围之外
        var visible = top >= outputEl.scrollTop - 20 &&
            top <= outputEl.scrollTop + outputEl.clientHeight;
        cursorEl.classList.toggle('hidden', !visible);

        cursorEl.style.left = left + 'px';
        cursorEl.style.top = top + 'px';
        cursorEl.style.height = height + 'px';
    }

    // ---------- Tab 补全 ----------
    // 与 cmd.exe 习惯一致：第一个 Tab 补全到候选的公共前缀，连续 Tab 在候选间循环
    var COMMANDS = ['add', 'cd', 'cls', 'dir', 'draw', 'hi', 'python', 'sub', 'type']; // secret 为隐藏彩蛋，不进补全
    var DRAW_NAMES = ['car', 'cat', 'dog', 'fish', 'yn'];

    // 根据当前输入内容计算补全候选
    // 返回 { start: 被替换片段的起始下标, candidates: [候选字符串] }
    function getCompletionCandidates(text) {
        var lastSpace = text.lastIndexOf(' ');
        var tokenStart = lastSpace + 1;
        var token = text.slice(tokenStart);

        // 正在输入命令名
        if (tokenStart === 0) {
            var lowerCmd = token.toLowerCase();
            return {
                start: 0,
                candidates: COMMANDS.filter(function (c) { return c.indexOf(lowerCmd) === 0; })
            };
        }

        var cmd = text.slice(0, lastSpace).trim().split(/\s+/)[0].toLowerCase();

        // draw 的图案名补全
        if (cmd === 'draw') {
            var lowerPic = token.toLowerCase();
            return {
                start: tokenStart,
                candidates: DRAW_NAMES.filter(function (n) { return n.indexOf(lowerPic) === 0; })
            };
        }

        // 路径补全（dir / cd / type）
        if (cmd !== 'dir' && cmd !== 'cd' && cmd !== 'type') {
            return { start: tokenStart, candidates: [] };
        }

        // 把参数拆成 目录前缀 + 名称前缀，目录前缀照常解析（支持绝对路径、相对路径、..）
        var idx = token.lastIndexOf('\\');
        var dirPart = idx >= 0 ? token.slice(0, idx + 1) : '';
        var prefix = (idx >= 0 ? token.slice(idx + 1) : token).toLowerCase();

        var baseDir = dirPart === '' ? interpreter.currentDir : interpreter.findDirectory(dirPart);
        if (!baseDir) return { start: tokenStart, candidates: [] };

        var dirsOnly = (cmd === 'cd'); // cd 只补目录，dir/type 目录和文件都补
        var candidates = [];
        var children = baseDir.children || [];
        for (var i = 0; i < children.length; i++) {
            var c = children[i];
            if (dirsOnly && c.type !== 'dir') continue;
            if (c.name.toLowerCase().indexOf(prefix) === 0) {
                candidates.push(dirPart + c.name);
            }
        }
        return { start: tokenStart, candidates: candidates };
    }

    function commonPrefix(arr) {
        if (arr.length === 0) return '';
        var p = arr[0];
        for (var i = 1; i < arr.length; i++) {
            while (p && arr[i].toLowerCase().indexOf(p.toLowerCase()) !== 0) {
                p = p.slice(0, -1);
            }
            if (!p) return '';
        }
        return p;
    }

    function applyCompletion(candidate) {
        currentEditEl.textContent = tabState.original.slice(0, tabState.start) + candidate;
        placeCaretEnd(currentEditEl);
    }

    function handleTab() {
        var text = currentEditEl.textContent;
        if (!tabState) {
            var info = getCompletionCandidates(text);
            if (info.candidates.length === 0) return;
            tabState = { original: text, start: info.start, candidates: info.candidates, idx: 0 };
            if (info.candidates.length > 1) {
                var cp = commonPrefix(info.candidates);
                if (cp.length > text.slice(info.start).length) {
                    applyCompletion(cp);
                    return;
                }
            }
            applyCompletion(info.candidates[0]);
            return;
        }
        // 连续 Tab：循环候选
        tabState.idx = (tabState.idx + 1) % tabState.candidates.length;
        applyCompletion(tabState.candidates[tabState.idx]);
    }

    function onInputKeydown(e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            handleTab();
            return;
        }
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') {
            tabState = null; // 一旦改动输入，补全循环状态失效
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            submitCommand();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (historyPos > 0) {
                historyPos -= 1;
                currentEditEl.textContent = history[historyPos];
                placeCaretEnd(currentEditEl);
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (historyPos < history.length - 1) {
                historyPos += 1;
                currentEditEl.textContent = history[historyPos];
            } else {
                historyPos = history.length;
                currentEditEl.textContent = '';
            }
            placeCaretEnd(currentEditEl);
        }
    }

    // 粘贴时只保留纯文本，避免富文本破坏终端样式
    function onInputPaste(e) {
        e.preventDefault();
        var text = (e.clipboardData || window.clipboardData).getData('text/plain');
        if (!text) return;
        // 按 cmd.exe 习惯：粘贴的换行不触发执行，去掉换行后再插入
        document.execCommand('insertText', false, text.replace(/\r?\n/g, ' '));
    }

    // ---------- 终端输出 ----------
    function addResponseLines(lines, isError) {
        for (var i = 0; i < lines.length; i++) {
            var div = document.createElement('div');
            div.className = isError ? 'term-line term-error' : 'term-line';
            div.textContent = lines[i];
            outputEl.appendChild(div);
        }
    }

    function scrollBottom() {
        outputEl.scrollTop = outputEl.scrollHeight;
        updateCursor();
    }

    // ---------- 树形目录（两棵视图共用同一份数据） ----------
    var nodeElementMap = new Map();   // 缩进视图：节点对象 -> 行DOM
    var vNodeElementMap = new Map();  // 上下层级视图：节点对象 -> 节点盒DOM

    function buildTree() {
        // 缩进视图（根节点在左）
        var container = $('treeView');
        container.innerHTML = '';
        nodeElementMap.clear();
        container.appendChild(buildTreeUl(FILESYSTEM, true));

        // 上下层级视图（根节点在上）
        var vContainer = $('vtreeView');
        vContainer.innerHTML = '';
        vNodeElementMap.clear();
        var rootUl = document.createElement('ul');
        rootUl.appendChild(buildVNode(FILESYSTEM));
        vContainer.appendChild(rootUl);
        renderKitIcons();
    }

    function buildTreeUl(node, isRoot) {
        var ul = document.createElement('ul');
        if (isRoot) ul.className = 'root-ul';

        var li = document.createElement('li');
        var row = document.createElement('div');
        row.className = 'tree-row ' + node.type;

        var arrow = document.createElement('span');
        arrow.className = 'arrow expanded';
        arrow.innerHTML = '<i class="cw-icon" data-lucide="ChevronRight" data-lucide-size="12"></i>';
        var icon = document.createElement('span');
        icon.className = 'icon';
        icon.innerHTML = node.type === 'dir'
            ? '<i class="cw-icon" data-lucide="Folder" data-lucide-size="14"></i>'
            : '<i class="cw-icon" data-lucide="File" data-lucide-size="14"></i>';
        var label = document.createElement('span');
        label.textContent = node.name;

        if (node.type === 'dir') {
            row.classList.add('dir');
            row.appendChild(arrow);
            row.addEventListener('click', function () {
                var childrenUl = li.querySelector(':scope > ul.tree-children');
                childrenUl.classList.toggle('collapsed');
                arrow.classList.toggle('expanded');
            });
        } else {
            arrow.innerHTML = '';
        }
        row.appendChild(icon);
        row.appendChild(label);
        li.appendChild(row);
        nodeElementMap.set(node, row);

        if (node.type === 'dir' && node.children && node.children.length > 0) {
            var childrenUl = document.createElement('ul');
            childrenUl.className = 'tree-children';
            for (var i = 0; i < node.children.length; i++) {
                childrenUl.appendChild(buildTreeUl(node.children[i], false));
            }
            li.appendChild(childrenUl);
        }
        ul.appendChild(li);
        return ul;
    }

    // 上下层级视图：递归构造节点（org-chart 风格，根在上）
    function buildVNode(node) {
        var li = document.createElement('li');

        var box = document.createElement('div');
        box.className = 'vnode ' + node.type;
        var icon = document.createElement('span');
        icon.className = 'icon';
        icon.innerHTML = node.type === 'dir'
            ? '<i class="cw-icon" data-lucide="Folder" data-lucide-size="14"></i>'
            : '<i class="cw-icon" data-lucide="File" data-lucide-size="14"></i>';
        var label = document.createElement('span');
        label.textContent = node.name;
        box.appendChild(icon);
        box.appendChild(label);
        li.appendChild(box);
        vNodeElementMap.set(node, box);

        if (node.type === 'dir' && node.children && node.children.length > 0) {
            var caret = document.createElement('span');
            caret.className = 'vcaret';
            caret.textContent = '▾';
            box.appendChild(caret);

            var childUl = document.createElement('ul');
            for (var i = 0; i < node.children.length; i++) {
                childUl.appendChild(buildVNode(node.children[i]));
            }
            li.appendChild(childUl);

            // 点击目录盒折叠/展开子树
            box.addEventListener('click', function (e) {
                e.stopPropagation();
                childUl.classList.toggle('collapsed');
                caret.classList.toggle('folded');
                updateCursor();
            });
        }
        return li;
    }

    // cd 成功后：两棵目录树同时高亮当前目录并展开祖先
    function highlightCurrentDir() {
        [nodeElementMap, vNodeElementMap].forEach(function (map) {
            map.forEach(function (row) { row.classList.remove('current'); });
            var row = map.get(interpreter.currentDir);
            if (!row) return;
            row.classList.add('current');
            expandAncestors(row);
            row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
    }

    // 从节点行向上逐层展开折叠的子列表
    function expandAncestors(row) {
        var el = row.parentElement; // li
        while (el) {
            if (el.tagName === 'UL') {
                if (el.classList.contains('collapsed')) {
                    el.classList.remove('collapsed');
                    // 同步折叠指示符与缩进视图箭头
                    var parentNodeBox = el.parentElement && el.parentElement.querySelector(':scope > .tree-row .arrow, :scope > .vnode .vcaret');
                    if (parentNodeBox) {
                        if (parentNodeBox.classList.contains('vcaret')) {
                            parentNodeBox.classList.remove('folded');
                        } else {
                            parentNodeBox.classList.add('expanded');
                        }
                    }
                }
                if (el.classList.contains('tree-children')) {
                    var arrow = el.parentElement && el.parentElement.querySelector(':scope > .tree-row .arrow');
                    if (arrow) arrow.classList.add('expanded');
                }
            }
            el = el.parentElement;
        }
    }

    // ---------- 资源管理器视图（当前工作目录内容） ----------
    // 只读展示：随 cd 的改变而改变，不提供点击切换目录的交互，
    // 避免关卡模式下意外改变当前目录导致判题不符合预期
    function renderExplorer() {
        var dir = interpreter.currentDir;

        // 面包屑：从根到当前目录（纯展示，分隔符在非首项之前）
        var crumbs = [];
        var node = dir;
        while (node) {
            crumbs.unshift(node);
            node = node.parent;
        }
        var pathEl = $('explorerPath');
        pathEl.innerHTML = '';
        for (var i = 0; i < crumbs.length; i++) {
            if (i > 0) {
                var sep = document.createElement('span');
                sep.className = 'exp-sep';
                sep.textContent = '›';
                pathEl.appendChild(sep);
            }
            var seg = document.createElement('span');
            seg.className = 'exp-crumb' + (i === crumbs.length - 1 ? ' current' : '');
            seg.textContent = crumbs[i].name;
            seg.title = crumbs[i].path;
            pathEl.appendChild(seg);
        }

        // 内容项：目录在前、文件在后，按名称排序
        var items = (dir.children || []).slice().sort(function (a, b) {
            if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
            return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
        });

        var itemsEl = $('explorerItems');
        itemsEl.innerHTML = '';
        $('explorerPreview').classList.add('hidden');

        if (items.length === 0) {
            var empty = document.createElement('div');
            empty.className = 'exp-empty';
            empty.textContent = '（空目录）';
            itemsEl.appendChild(empty);
        }

        items.forEach(function (c) {
            var item = document.createElement('div');
            item.className = 'exp-item ' + c.type;
            var icon = document.createElement('span');
            icon.className = 'exp-icon';
            icon.innerHTML = c.type === 'dir'
                ? '<i class="cw-icon" data-lucide="Folder" data-lucide-size="14"></i>'
                : '<i class="cw-icon" data-lucide="File" data-lucide-size="14"></i>';
            var label = document.createElement('span');
            label.className = 'exp-label';
            label.textContent = c.name;
            item.appendChild(icon);
            item.appendChild(label);
            item.title = c.type === 'dir'
                ? '<DIR>  ' + c.date + ' ' + c.time
                : c.size + ' 字节  ' + c.date + ' ' + c.time + '\n点击预览文件内容';
            if (c.type === 'file') {
                item.addEventListener('click', function () { showFilePreview(c); });
            }
            itemsEl.appendChild(item);
        });
        renderKitIcons();
    }

    function showFilePreview(file) {
        var p = $('explorerPreview');
        p.innerHTML = '';
        var title = document.createElement('div');
        title.className = 'exp-preview-title';
        title.textContent = file.name + '（' + file.size + ' 字节）';
        var pre = document.createElement('pre');
        pre.className = 'exp-preview-content';
        pre.textContent = file.content || '（无法显示内容）';
        p.appendChild(title);
        p.appendChild(pre);
        p.classList.remove('hidden');
    }

    // ---------- 关卡指引 ----------
    var TOTAL = STEPS.length - 2; // 去掉开场(0)和通关结语，共50关

    // 每关的"正确当前目录"：dirs[N-1] = 进入第 N 关时应有的目录（静态推算，详见 levels.js）
    var expectedDirs = computeExpectedDirs(CmdInterpreter);
    var lastStepIndex = -1; // 上一次渲染的关卡号，用于检测"进入新关卡"

    // ---------- 完成度（前缀模型）与持久化 ----------
    // completedUpTo = 当前回退周期内已完成的最大关卡号（1..completedUpTo 全部完成），
    // 只有 completedUpTo 达到 TOTAL 才允许弹通关弹窗。
    // 持久化到 localStorage（含刷新后应恢复到的关卡位置），刷新后恢复。
    var PROGRESS_KEY = 'cmdsim.progress';

    function loadProgress() {
        try {
            var raw = JSON.parse(localStorage.getItem(PROGRESS_KEY));
            if (raw && typeof raw === 'object') {
                var u = parseInt(raw.completedUpTo, 10);
                var sIdx = parseInt(raw.stepIndex, 10);
                if (isNaN(u) || u < 0 || u > TOTAL) u = 0;
                if (isNaN(sIdx) || sIdx < 0 || sIdx > TOTAL) sIdx = (u >= 1 ? Math.min(u + 1, TOTAL) : 0);
                return { completedUpTo: u, stepIndex: sIdx };
            }
        } catch (e) { /* localStorage 不可用或损坏时按无存档处理 */ }
        return { completedUpTo: 0, stepIndex: 0 };
    }

    // 保存当前完成度与位置（务必在 completedUpTo / state.stepIndex 变更之后调用）
    function saveProgress() {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completedUpTo: completedUpTo, stepIndex: state.stepIndex }));
        } catch (e) { /* 忽略 */ }
    }

    var progress = loadProgress();
    var completedUpTo = progress.completedUpTo;
    state.stepIndex = progress.stepIndex; // 有存档则回到存档时的关卡，否则从开场开始
    var pendingRollback = -1; // 组回退两步确认：待确认的组下标

    // ---------- 学号 ----------
    // 进入第1关时（首次/回退到第1组/重做第1组）登记，显示在左上角，通关时与时间一起展示。
    // 多名学生先后使用同一浏览器：重新开始/组回退会清空学号，从而再次弹出登记。
    var studentId = loadStudentId();
    var idPromptOpen = false;

    function loadStudentId() {
        try { return (localStorage.getItem('cmdsim.studentId') || '').trim(); } catch (e) { return ''; }
    }

    function saveStudentId(id) {
        try {
            localStorage.setItem('cmdsim.studentId', id);
            localStorage.setItem('cmdsim.lastStudentId', id); // 仅供下次登记预填
        } catch (e) { /* 忽略 */ }
    }

    function clearStudentId() {
        try { localStorage.removeItem('cmdsim.studentId'); } catch (e) { /* 忽略 */ }
    }

    // 刷新当前提示符行的路径显示（校正目录后提示符必须同步，否则显示与真值不一致）
    function refreshPromptPath() {
        if (currentPathEl) currentPathEl.textContent = interpreter.currentDir.path + '>';
    }

    // 清空终端全部内容。注意必须把闪动光标元素重新挂回输出区——
    // 它在启动时 appendChild 到 outputEl，innerHTML='' 会把它一起清掉，导致重开后没有光标
    function clearTerminal() {
        outputEl.innerHTML = '';
        outputEl.appendChild(cursorEl);
        cursorEl.classList.add('hidden');
    }

    // 进入关卡时自动校正当前目录：正常通关时本就等于预期值（无感无操作）；
    // 跳关/自由练习切回时补上跳过的 cd 状态；中途误用 cd 漂移则自动归位
    function autoCorrectDir() {
        if (state.mode !== 'level') {
            lastStepIndex = -1; // 自由练习不校正，切回关卡模式时重新触发
            return;
        }
        if (state.stepIndex === lastStepIndex || state.stepIndex < 1) return;
        var expected = expectedDirs[state.stepIndex - 1];
        if (expected) {
            interpreter.currentDir = interpreter.findDirectory(expected);
            refreshPromptPath();
            highlightCurrentDir();
            renderExplorer();
        }
        lastStepIndex = state.stepIndex;
    }

    // 重置本关目录（第16关起显示按钮）：关卡中途输错 cd 漂移时手动恢复
    function resetLevelDir() {
        if (state.mode !== 'level' || state.stepIndex < 1) return;
        var expected = expectedDirs[state.stepIndex - 1];
        if (!expected) return;
        interpreter.currentDir = interpreter.findDirectory(expected);
        refreshPromptPath();
        highlightCurrentDir();
        renderExplorer();
        focusInput();
    }

    $('btnResetLevel').addEventListener('click', resetLevelDir);

    // ---------- "显示标题"勾选引导（needHeader 关卡） ----------
    // 未勾选时：右上角选项脉冲高亮 + 气泡提示，并锁定终端输入，引导学生先勾选
    function headerGuideActive() {
        var rule = STEPS[state.stepIndex] && STEPS[state.stepIndex].check;
        // 注意必须转成布尔：&&链短路时返回 undefined，
        // classList.toggle(cls, undefined) 会被当作"无 force 翻转"而错误地加上类
        return !!(state.mode === 'level' && rule && rule.needHeader && !getShowHeader());
    }

    function applyInputLock() {
        if (currentEditEl) {
            currentEditEl.contentEditable = inputLocked() ? 'false' : 'true';
        }
    }

    function updateHeaderGuide() {
        var active = headerGuideActive();
        $('showHeaderWrap').classList.toggle('guide-glow', active);
        $('headerGuideOverlay').classList.toggle('hidden', !active);
        if (active) positionGuideSpot();
        applyInputLock();
    }

    // 把聚光灯"亮洞"对准右上角的显示标题选项（fixed 定位 + 视口坐标，直接可用）
    function positionGuideSpot() {
        var spot = $('headerGuideSpot');
        var r = $('showHeaderWrap').getBoundingClientRect();
        spot.style.left = (r.left - 10) + 'px';
        spot.style.top = (r.top - 8) + 'px';
        spot.style.width = (r.width + 20) + 'px';
        spot.style.height = (r.height + 16) + 'px';
    }

    window.addEventListener('resize', function () {
        if (!$('headerGuideOverlay').classList.contains('hidden')) positionGuideSpot();
        if (!$('treeGuideOverlay').classList.contains('hidden')) positionTreeGuideSpot();
        if (!$('promptGuideOverlay').classList.contains('hidden')) positionPromptGuideSpot();
    });

    // 终端滚动时，提示符导览的亮洞跟随当前提示符
    outputEl.addEventListener('scroll', function () {
        if (!$('promptGuideOverlay').classList.contains('hidden')) positionPromptGuideSpot();
    });

    // ---------- 第18关目录树导览 ----------
    // 大面积引导：聚光灯罩住右侧两棵目录树，模态卡片讲解两种视图，点"确定"后才开始本关任务
    var treeGuideShown = false;

    function treeGuideActive() {
        var step = STEPS[state.stepIndex];
        return state.mode === 'level' && step && step.guide === 'tree' && !treeGuideShown;
    }

    function updateTreeGuide() {
        var active = treeGuideActive();
        $('treeGuideOverlay').classList.toggle('hidden', !active);
        if (active) positionTreeGuideSpot();
        applyInputLock();
    }

    // 亮洞 = 缩进目录树栏与层级目录树栏的并集矩形
    function positionTreeGuideSpot() {
        var spot = $('treeGuideSpot');
        var a = $('treePanel').getBoundingClientRect();
        var b = $('vtreePanel').getBoundingClientRect();
        spot.style.left = (a.left - 8) + 'px';
        spot.style.top = (a.top - 8) + 'px';
        spot.style.width = (b.right - a.left + 16) + 'px';
        spot.style.height = (Math.max(a.bottom, b.bottom) - a.top + 16) + 'px';
    }

    // 输入锁 = 任一引导处于激活状态（needHeader 未勾选 / 各导览未确认 / 小测未答对 / 目录测验未答对 / 学号未登记）
    function inputLocked() {
        return headerGuideActive() || treeGuideActive() || promptGuideActive() ||
            quizGuideActive() || dirQuizOpen || idPromptOpen;
    }

    $('treeGuideOk').addEventListener('click', function () {
        treeGuideShown = true;
        updateTreeGuide();
        focusInput();
    });

    // ---------- 第21关提示符导览 ----------
    // 大面积引导：聚光灯罩住当前输入行提示符（路径 + >），讲解"当前所处目录"，点"确定"后才开始本关任务
    var promptGuideShown = false;

    function promptGuideActive() {
        var step = STEPS[state.stepIndex];
        return state.mode === 'level' && step && step.guide === 'prompt' && !promptGuideShown;
    }

    function updatePromptGuide() {
        var active = promptGuideActive();
        $('promptGuideOverlay').classList.toggle('hidden', !active);
        if (active) positionPromptGuideSpot();
        applyInputLock();
    }

    // 亮洞对准当前输入行的提示符（路径 + >）；终端滚动时跟随。
    // 亮洞四周多留空白并加粗边框，确保学生注意到提示符区域
    function positionPromptGuideSpot() {
        if (!currentPathEl) return;
        var spot = $('promptGuideSpot');
        var r = currentPathEl.getBoundingClientRect();
        spot.style.left = (r.left - 14) + 'px';
        spot.style.top = (r.top - 10) + 'px';
        spot.style.width = (r.width + 28) + 'px';
        spot.style.height = (r.height + 20) + 'px';
    }

    $('promptGuideOk').addEventListener('click', function () {
        promptGuideShown = true;
        updatePromptGuide();
        focusInput();
    });

    // ---------- "当前目录"小测（第25/33/35/37/40/41/46关） ----------
    // 隐藏右侧目录树，模态卡片让学生答出当前目录；答对才恢复显示并解锁，开始本关任务
    // 每个带 guide:'quiz' 的关卡各自触发一次，按关卡序号记录是否已答过
    var quizDoneSteps = {};

    function quizGuideActive() {
        var step = STEPS[state.stepIndex];
        return state.mode === 'level' && step && step.guide === 'quiz' && !quizDoneSteps[state.stepIndex];
    }

    function updateQuizGuide() {
        var active = quizGuideActive();
        $('quizGuideOverlay').classList.toggle('hidden', !active);
        mainEl.classList.toggle('trees-hidden', active);
        applyLayout(); // 激活：布局退化为两栏；恢复：还原四栏
        applyInputLock();
        if (active) {
            $('quizGuideInput').value = '';
            $('quizGuideError').classList.add('hidden');
            setTimeout(function () { $('quizGuideInput').focus(); }, 0);
        }
    }

    function checkQuizAnswer() {
        // 归一化：去首尾空白与结尾反斜杠、忽略大小写后比较
        var val = $('quizGuideInput').value.trim().replace(/\\+$/, '').toLowerCase();
        var ans = interpreter.currentDir.path.replace(/\\+$/, '').toLowerCase();
        if (val !== '' && val === ans) {
            quizDoneSteps[state.stepIndex] = true;
            updateQuizGuide();
            focusInput();
        } else {
            $('quizGuideError').classList.remove('hidden');
            $('quizGuideInput').focus();
            $('quizGuideInput').select();
        }
    }

    $('quizGuideOk').addEventListener('click', checkQuizAnswer);
    // 回车提交由全局 keydown 统一处理（弹窗打开时回车 = 点确定）

    // ---------- "目录内容/样例"测验（多选 / 单选 / 填空 三种题型，可链式追加附加题） ----------
    // 触发方式：① quizAfter——命令判题通过后弹出、延迟过关（第18关）
    //           ② quizOnEnter——进入关卡时作为任务门槛弹出（第20/21/24/30/39关）
    //           ③ quizOnEnter.extra——主问答对后立即追加的附加题（第21关）
    // 选项每次打开随机排序（Fisher-Yates），防止学生之间互抄正确选项的位置
    var dirQuizDoneSteps = {};
    var dirQuizExtraDone = {};
    var dirQuizOpen = false;
    var dirQuizPassMode = false;
    var dirQuizCurrent = null; // 当前展示的题目数据

    function openDirQuiz(quizData, passMode) {
        dirQuizOpen = true;
        dirQuizPassMode = passMode;
        $('dirQuizOverlay').classList.remove('hidden');
        buildDirQuizList(quizData);
        mainEl.classList.add('trees-hidden'); // 与小测一致：隐藏右侧两棵树
        applyLayout();
        applyInputLock();
    }

    // 测验选项前的目录/文件图标（“目录/文件”文案保持原样，只把 emoji 换成 lucide）
    function appendTypeIcon(label, type, name) {
        var icon = document.createElement('i');
        icon.className = 'cw-icon';
        icon.setAttribute('data-lucide', type === 'dir' ? 'Folder' : 'File');
        icon.setAttribute('data-lucide-size', '14');
        label.appendChild(icon);
        label.appendChild(document.createTextNode((type === 'dir' ? ' 目录 ' : ' 文件 ') + name));
    }

    function buildDirQuizList(quizData) {
        dirQuizCurrent = quizData;
        // 加宽弹窗（含 dir 输出样例的题目不换行）
        $('dirQuizCallout').classList.toggle('wide', !!quizData.wide);
        var descHtml = '';
        if (quizData.sample) {
            // dir 输出样例：等宽字体、禁止换行，每行一个目录/文件信息
            descHtml += '<div class="dir-sample">' +
                quizData.sample.map(function (l) { return escapeHtml(l); }).join('\n') + '</div>';
        }
        var list = $('dirQuizList');
        list.innerHTML = '';
        var opts = quizData.options ? quizData.options.slice() : [];
        for (var i = opts.length - 1; i > 0; i--) { // Fisher-Yates 洗牌
            var j = Math.floor(Math.random() * (i + 1));
            var t = opts[i]; opts[i] = opts[j]; opts[j] = t;
        }

        if (quizData.input) {
            // 填空模式：输入框作答（答案归一化比较）
            $('dirQuizTitle').textContent = quizData.title;
            $('dirQuizDesc').innerHTML = descHtml + quizData.desc;
            $('dirQuizError').textContent = quizData.errorText || '不对哦，再想一想。';
            list.innerHTML = '<input id="dirQuizInput" type="text" spellcheck="false" autocomplete="off" placeholder="输入绝对路径，例如 C:\\docs">';
        } else if (quizData.sampleMulti) {
            // 样例多选模式：虚构目录的样例，正确项由 correct 标注（不走文件系统推导）
            $('dirQuizTitle').textContent = quizData.title;
            $('dirQuizDesc').innerHTML = descHtml + quizData.desc;
            $('dirQuizError').textContent = quizData.errorText || '还有勾错的——再对照 dir 输出样例看看。';
            opts.forEach(function (opt) {
                var label = document.createElement('label');
                label.className = 'dq-item';
                var cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.setAttribute('data-correct', opt.correct ? '1' : '0');
                label.appendChild(cb);
                appendTypeIcon(label, opt.type, opt.name);
                list.appendChild(label);
            });
        } else if (quizData.single) {
            // 单选模式：文字选项（单选按钮），正确项由 correct 标注
            $('dirQuizTitle').textContent = quizData.title;
            $('dirQuizDesc').innerHTML = descHtml + quizData.desc;
            $('dirQuizError').textContent = quizData.errorText || '不对哦，再想一想。';
            opts.forEach(function (opt) {
                var label = document.createElement('label');
                label.className = 'dq-item';
                var radio = document.createElement('input');
                radio.type = 'radio';
                radio.name = 'dq-single';
                radio.setAttribute('data-correct', opt.correct ? '1' : '0');
                label.appendChild(radio);
                label.appendChild(document.createTextNode(' ' + opt.text));
                list.appendChild(label);
            });
        } else {
            // 多选模式：目录内容勾选（正确性按文件系统实时推导）
            var dir = quizData.dir;
            $('dirQuizTitle').textContent = '眼力考验 · ' + dir + ' 里有什么';
            $('dirQuizDesc').innerHTML = descHtml +
                '刚才 <b class="qz-yellow">dir ' + dir + '</b> 列出了该目录的内容。请勾选其中<b class="qz-green">真实存在</b>的项目——注意区分目录和文件，里面有陷阱：';
            $('dirQuizError').textContent = '还有勾错的——再对照终端里 dir ' + dir + ' 的输出看看。';
            opts.forEach(function (opt) {
                var label = document.createElement('label');
                label.className = 'dq-item';
                var cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.setAttribute('data-name', opt.name);
                cb.setAttribute('data-type', opt.type);
                label.appendChild(cb);
                appendTypeIcon(label, opt.type, opt.name);
                list.appendChild(label);
            });
        }
        $('dirQuizError').classList.add('hidden');
        renderKitIcons();
    }

    // 进入关卡时的门槛式测验（renderGuide 调用）
    function updateDirQuiz() {
        var step = STEPS[state.stepIndex];
        if (state.mode === 'level' && step && step.quizOnEnter && !dirQuizDoneSteps[state.stepIndex]) {
            openDirQuiz(step.quizOnEnter, false);
        }
    }

    function checkDirQuiz() {
        var quizData = dirQuizCurrent;
        var allOk;

        if (quizData.input) {
            // 填空：归一化（去空白/结尾反斜杠、忽略大小写）后与标准答案比较
            var inp = $('dirQuizInput');
            var norm = function (s) { return (s || '').trim().replace(/\\+$/, '').toLowerCase(); };
            var val = norm(inp ? inp.value : '');
            allOk = val !== '' && val === norm(quizData.answer);
        } else if (quizData.sampleMulti) {
            // 样例多选：勾选集合须与 correct 标注完全一致
            allOk = true;
            Array.prototype.forEach.call($('dirQuizList').querySelectorAll('input[type="checkbox"]'), function (cb) {
                if (cb.checked !== (cb.getAttribute('data-correct') === '1')) allOk = false;
            });
        } else if (quizData.single) {
            // 单选：必须选中唯一标注 correct 的选项
            var picked = null;
            Array.prototype.forEach.call($('dirQuizList').querySelectorAll('input[type="radio"]'), function (r) {
                if (r.checked) picked = r;
            });
            allOk = !!picked && picked.getAttribute('data-correct') === '1';
        } else {
            // 多选：勾选集合须与测验目录的真实子项（名称+类型）完全一致
            var children = (interpreter.findDirectory(quizData.dir) || { children: [] }).children || [];
            allOk = true;
            Array.prototype.forEach.call($('dirQuizList').querySelectorAll('input[type="checkbox"]'), function (cb) {
                var name = cb.getAttribute('data-name');
                var type = cb.getAttribute('data-type');
                var isReal = children.some(function (c) { return c.name === name && c.type === type; });
                if (cb.checked !== isReal) allOk = false;
            });
        }

        if (!allOk) {
            $('dirQuizError').classList.remove('hidden');
            var inp2 = $('dirQuizInput');
            if (inp2) { inp2.focus(); inp2.select(); }
            return;
        }

        // 主问答对后若有未作答的附加题 → 立即切换到附加题（弹窗保持打开）
        var extra = STEPS[state.stepIndex].quizOnEnter && STEPS[state.stepIndex].quizOnEnter.extra;
        if (extra && !dirQuizExtraDone[state.stepIndex]) {
            dirQuizExtraDone[state.stepIndex] = true;
            buildDirQuizList(extra);
            return;
        }

        dirQuizDoneSteps[state.stepIndex] = true;
        closeDirQuiz();
    }

    function closeDirQuiz() {
        var wasPassMode = dirQuizPassMode;
        dirQuizOpen = false;
        dirQuizPassMode = false;
        dirQuizCurrent = null;
        $('dirQuizOverlay').classList.add('hidden');
        mainEl.classList.remove('trees-hidden');
        applyLayout();
        applyInputLock();
        focusInput(); // 关闭弹窗后光标自动回到终端输入行（门槛模式过关动画期间也保持焦点）
        if (wasPassMode) {
            // 延迟的过关流程继续执行（统一走完成度状态机）
            handleLevelPassed();
        }
    }

    $('dirQuizOk').addEventListener('click', checkDirQuiz);

    // ---------- 弹窗拖动与回车确认 ----------
    // 把弹窗卡片变为可拖动（按住标题栏/拖柄移动），避免遮挡 dir 输出、命令提示符等内容
    function makeDraggable(callout, handleSel) {
        var handle = callout.querySelector(handleSel) || callout;
        handle.style.cursor = 'move';
        handle.addEventListener('mousedown', function (e) {
            if (e.button !== 0) return;
            e.preventDefault(); // 防止拖动时选中卡片内文本
            var r = callout.getBoundingClientRect();
            // 从居中布局脱离为固定坐标（保持当前视觉位置不变）
            callout.style.position = 'fixed';
            callout.style.transform = 'none';
            callout.style.margin = '0';
            callout.style.left = r.left + 'px';
            callout.style.top = r.top + 'px';
            var startX = e.clientX, startY = e.clientY, baseL = r.left, baseT = r.top;
            function onMove(ev) {
                var l = Math.max(8, Math.min(window.innerWidth - 90, baseL + ev.clientX - startX));
                var t = Math.max(8, Math.min(window.innerHeight - 60, baseT + ev.clientY - startY));
                callout.style.left = l + 'px';
                callout.style.top = t + 'px';
            }
            function onUp() {
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
            }
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        });
    }

    [
        [$('idPromptCallout'), '.qz-title'],
        [$('quizGuideCallout'), '.qz-title'],
        [$('dirQuizCallout'), '.qz-title'],
        [$('headerGuideCallout'), '.drag-handle'],
        [$('treeGuideCallout'), '.tg-title'],
        [$('promptGuideCallout'), '.pg-title'],
        [$('finalBox'), '#finalTitle']
    ].forEach(function (pair) {
        if (pair[0]) makeDraggable(pair[0], pair[1]);
    });

    // 回车确认：任一模态弹窗打开时，回车等同于点击其确定按钮（全程可用键盘完成）
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        if (!$('idPromptOverlay').classList.contains('hidden')) {
            e.preventDefault();
            submitStudentId();
        } else if (!$('quizGuideOverlay').classList.contains('hidden')) {
            e.preventDefault();
            checkQuizAnswer();
        } else if (!$('dirQuizOverlay').classList.contains('hidden')) {
            e.preventDefault();
            checkDirQuiz();
        } else if (!$('treeGuideOverlay').classList.contains('hidden')) {
            e.preventDefault();
            $('treeGuideOk').click();
        }
    });

    // ---------- 学号登记（进入第1关时） ----------
    function loadLastStudentId() {
        try { return (localStorage.getItem('cmdsim.lastStudentId') || '').trim(); } catch (e) { return ''; }
    }

    function updateStudentIdBar() {
        var bar = $('studentIdBar');
        bar.textContent = '学号：' + studentId;
        bar.classList.toggle('hidden', !studentId);
    }

    // 进入第1关且尚未登记学号时弹出登记浮层（首次/重新开始/回退到第1组/重做第1组都会走到这里）
    function updateIdPrompt() {
        updateStudentIdBar();
        var shouldOpen = state.mode === 'level' && state.stepIndex === 1 && !studentId;
        if (shouldOpen && !idPromptOpen) {
            idPromptOpen = true;
            applyInputLock(); // 弹出时锁定终端输入
            $('idPromptOverlay').classList.remove('hidden');
            $('studentIdInput').value = loadLastStudentId(); // 预填上一位同学的学号，方便改着用
            $('studentIdError').classList.add('hidden');
            setTimeout(function () {
                $('studentIdInput').focus();
                $('studentIdInput').select();
            }, 0);
        }
    }

    function submitStudentId() {
        var val = $('studentIdInput').value.trim();
        if (val === '') {
            $('studentIdError').classList.remove('hidden');
            $('studentIdInput').focus();
            return;
        }
        studentId = val;
        saveStudentId(val);
        idPromptOpen = false;
        $('idPromptOverlay').classList.add('hidden');
        $('studentIdError').classList.add('hidden');
        updateStudentIdBar();
        applyInputLock();
        focusInput();
    }

    $('studentIdOk').addEventListener('click', submitStudentId);
    // 回车提交由全局 keydown 统一处理

    // 指引文案里的播放三角（U+25B6，levels.js 原文）经 richTextToHtml 转义后仍是纯字符，这里在写入 DOM 时换成图标
    var GUIDE_PLAY_ICON = '<i class="cw-icon" data-lucide="Play" data-lucide-size="14"></i>';
    function setGuideHtml(html) {
        guideTextEl.innerHTML = html.split('\u25B6').join(GUIDE_PLAY_ICON);
        renderKitIcons();
    }

    function renderGuide() {
        autoCorrectDir();
        // "重置本关目录"按钮：第16关起显示（重放学生可能在 dir 关卡误用 cd 漂移）
        $('btnResetLevel').classList.toggle('hidden',
            !(state.mode === 'level' && state.stepIndex >= 16 && state.stepIndex <= TOTAL));
        updateHeaderGuide(); // 关卡切换/模式切换后重新评估勾选引导与输入锁
        updateTreeGuide();
        updatePromptGuide();
        updateQuizGuide();
        updateDirQuiz();
        updateIdPrompt();

        if (state.mode === 'free') {
            stepBadgeEl.textContent = '自由练习';
            progressFillEl.style.width = '100%';
            setGuideHtml(richTextToHtml(
                '当前是<color=green><b>自由练习模式</b></color>，没有关卡目标，可以随意尝试所有命令。\n\n' +
                '可用命令：\n' +
                '  <color=yellow><b>dir [路径]</b></color>        列出目录内容\n' +
                '  <color=yellow><b>cd 路径</b></color>          改变工作目录（支持 ..）\n' +
                '  <color=yellow><b>type 文件路径</b></color>    查看文本文件内容\n' +
                '  <color=yellow><b>python 脚本路径</b></color>  运行 Python 脚本\n' +
                '  <color=yellow><b>draw 名称</b></color>        画图案（dog/cat/fish/car/yn）\n' +
                '  <color=yellow><b>add 数1 数2</b></color>      加法\n' +
                '  <color=yellow><b>sub 数1 数2</b></color>      减法\n' +
                '  <color=yellow><b>cls</b></color>               清屏（清除历史记录）\n' +
                '  <color=yellow><b>hi</b></color>               打个招呼\n\n' +
                '提示：勾选终端上方的“显示标题”可让 dir 输出表头。\n' +
                '按 ↑/↓ 可翻看输入历史，按 Tab 可补全命令和路径。'
            ));
            return;
        }

        var step = STEPS[state.stepIndex];
        if (state.stepIndex === 0) {
            stepBadgeEl.textContent = '开始';
        } else if (state.stepIndex > TOTAL) {
            stepBadgeEl.textContent = '已完成';
        } else {
            stepBadgeEl.textContent = '第 ' + state.stepIndex + ' / ' + TOTAL + ' 关';
        }
        // 开场介绍阶段显示"开始第一关"入口，进入关卡后隐藏
        $('btnStartLevel').classList.toggle('hidden', state.stepIndex !== 0);
        progressFillEl.style.width = (completedUpTo / TOTAL * 100) + '%'; // 进度 = 已完成关卡数
        var html = '';
        if (state.stepIndex === TOTAL && completedUpTo < TOTAL) {
            // 做完了最后一关但前面的组未全部完成：不得通关，引导组回退
            html += '<div class="final-notice">还有未完成的练习组，全部完成后才能通关。可通过下方组回退重新练习。</div>';
        }
        html += richTextToHtml(step.text);
        html += buildGroupPanel();
        setGuideHtml(html);
        guideTextEl.scrollTop = 0;
    }

    // ---------- 练习组面板 ----------
    function buildGroupPanel() {
        var html = '<div class="group-title">—— 练习组 ——</div>';
        GROUPS.forEach(function (g, gi) {
            var status, cls;
            var isCurrent = g.first <= state.stepIndex && state.stepIndex <= g.last;
            if (g.last <= completedUpTo) { status = '✓ 已完成'; cls = 'done'; }
            else if (isCurrent) { status = '● 进行中'; cls = 'current'; }
            else { status = '○ 未开始'; cls = 'todo'; }
            html += '<div class="group-row ' + cls + '">' +
                '<span class="group-label">第' + (gi + 1) + '组 ' + g.name + '（' + g.first + '-' + g.last + '关）</span>' +
                '<span class="group-status">' + status + '</span>';
            // 已完成的早期组 → "回退"（重做）；当前进行中的组 → "重做"（回到本组第1关，本组重置为未完成）
            if (g.last < state.stepIndex && g.last <= completedUpTo) {
                html += '<button class="group-back" data-group="' + gi + '">' +
                    (pendingRollback === gi ? '确认回退？' : '回退') + '</button>';
            } else if (isCurrent) {
                html += '<button class="group-back" data-group="' + gi + '">' +
                    (pendingRollback === gi ? '确认重做？' : '重做') + '</button>';
            }
            html += '</div>';
        });
        return html;
    }

    // 组回退按钮（事件委托：组面板随 innerHTML 重建）
    guideTextEl.addEventListener('click', function (e) {
        var node = e.target;
        while (node && node !== guideTextEl && !node.classList.contains('group-back')) {
            node = node.parentNode;
        }
        if (!node || node === guideTextEl) return;
        var gi = parseInt(node.getAttribute('data-group'), 10);
        if (isNaN(gi)) return;
        if (pendingRollback === gi) {
            pendingRollback = -1;
            rollbackToGroup(gi);
        } else {
            pendingRollback = gi;
            renderGuide(); // 按钮文字变为"确认回退？"
            setTimeout(function () {
                if (pendingRollback === gi) {
                    pendingRollback = -1;
                    renderGuide();
                }
            }, 4000);
        }
    });

    // 回退到第 gi 组的起始关卡：该组及之后的全部组重置为未完成
    function rollbackToGroup(gi) {
        completedUpTo = GROUPS[gi].first - 1;
        state.stepIndex = GROUPS[gi].first;
        saveProgress();
        if (gi === 0) {
            // 回退/重做第1组：进入第1关时需重新登记学号
            studentId = '';
            clearStudentId();
        }
        quizDoneSteps = {}; // 重做的关卡重新触发各自的引导与测验
        dirQuizDoneSteps = {};
        treeGuideShown = false;
        promptGuideShown = false;
        pendingRollback = -1;
        lastStepIndex = -1; // 触发目录自动校正
        renderGuide();
        focusInput();
    }

    // ---------- 关卡推进 ----------
    // 对应 DescriptionManager.Pass() / ThisDoneAndToNext()
    function showPassToastThen(cb) {
        advancing = true;
        passToastEl.classList.remove('hidden');
        setTimeout(function () {
            passToastEl.classList.add('hidden');
            advancing = false;
            if (cb) cb();
            renderGuide();
        }, 2000);
    }

    function advanceAfterPass() {
        showPassToastThen(function () {
            state.stepIndex += 1;
            saveProgress();
        });
    }

    // 统一过关处理：前缀完成度推进 + 通关判定 + 进入下一关/停留本关
    function handleLevelPassed() {
        var n = state.stepIndex;
        if (n === completedUpTo + 1) {
            completedUpTo = n; // 仅线性通过时推进前缀；跳关通过的不推进
            saveProgress();
        }
        if (completedUpTo >= TOTAL) {
            finishAll(); // 全部关卡完成 → 通关弹窗
        } else if (n === completedUpTo) {
            advanceAfterPass(); // 刚推进前缀 → 进入下一关（含自动进入下一组首关）
        } else {
            // 跳关通过的前置未完成关卡 / 最后一关但前面未齐：停留本关，靠组面板与提示引导回退
            showPassToastThen(null);
        }
    }

    // 日期时间格式化：2026/11/08 18:05:33
    function fmtTime(d) {
        var pad2 = function (x) { return (x < 10 ? '0' : '') + x; };
        return d.getFullYear() + '/' + pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) +
            ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
    }

    // 对应 ThisDoneAndToFinal()
    var finalClockTimer = null; // 通关弹窗的动态时钟（弹窗关闭时清除）

    function finishAll() {
        state.stepIndex += 1;
        renderGuide();
        // 通关元信息：学号 + 完成时间（固定）+ 当前时间（每秒刷新的动态时钟，
        // 弹窗开着就一直走时，截图的时间会冻结，以此区分真完成还是旧截图）
        var meta = $('finalMeta');
        meta.textContent = '学号：' + (studentId || '未填写');
        meta.appendChild(document.createElement('br'));
        meta.appendChild(document.createTextNode('完成时间：' + fmtTime(new Date())));
        meta.appendChild(document.createElement('br'));
        meta.appendChild(document.createTextNode('当前时间：'));
        var clock = document.createElement('span');
        clock.id = 'finalClock';
        meta.appendChild(clock);
        var tick = function () { clock.textContent = fmtTime(new Date()); };
        tick();
        if (finalClockTimer) clearInterval(finalClockTimer);
        finalClockTimer = setInterval(tick, 1000);
        finalOverlayEl.classList.remove('hidden');
    }

    // ---------- 命令提交 ----------
    function submitCommand() {
        // contenteditable 可能把结尾空格存成不换行空格，统一归一化为普通空格
        var userInput = currentEditEl.textContent.replace(/ /g, ' ');
        tabState = null; // 提交后补全循环状态失效
        if (userInput.trim() === '') {
            // 空命令：与真实 cmd.exe 一致，仅换一个新提示符行
            freezePromptLine('');
            createPromptLine();
            focusInput();
            return;
        }

        var dirBefore = interpreter.currentDir.path; // 执行前的工作目录（对应 strPrompt）

        // 记录历史
        history.push(userInput);
        historyPos = history.length;

        // 定格当前行
        freezePromptLine(userInput);

        // 执行
        var result = interpreter.interpret(userInput, getShowHeader());
        addResponseLines(result.response, result.resultType === 1);

        if (result.clearScreen) {
            // 与真实 cmd 一致：连同刚定格的 cls 回显一起清掉，只留新提示符
            outputEl.innerHTML = '';
            outputEl.appendChild(cursorEl);
        }

        if (result.dirChanged) {
            highlightCurrentDir();
            renderExplorer();
        }

        // 新提示符行
        createPromptLine();
        scrollBottom();
        focusInput();

        // 关卡判题：只在命令成功执行时进行（对应C#中事件只在成功路径触发）
        if (state.mode === 'level' && result.resultType === 0 && !advancing) {
            var cmdTokens = userInput.trim().split(/\s+/);

            // 跳关秘籍 hi k N
            var doneTo = parseDoneCommand(cmdTokens);
            if (doneTo !== null) {
                // 教师调试命令：hi d N → 前 N 关标记已完成并进入第 N+1 关
                completedUpTo = Math.max(0, Math.min(doneTo, TOTAL));
                state.stepIndex = Math.min(completedUpTo + 1, TOTAL);
                saveProgress();
                lastStepIndex = -1; // 触发目录自动校正
                renderGuide();
            } else {
                var jumpTo = parseJumpCommand(cmdTokens);
                if (jumpTo !== null && jumpTo < STEPS.length - 1) {
                    state.stepIndex = jumpTo;
                    renderGuide();
                }

                var rule = STEPS[state.stepIndex].check;
                if (checkPass(rule, dirBefore, cmdTokens, getShowHeader())) {
                    var curStep = STEPS[state.stepIndex];
                    if (curStep.quizAfter && !dirQuizDoneSteps[state.stepIndex]) {
                        // 判题已通过，但需先完成"目录内容"测验才真正过关
                        openDirQuiz(curStep.quizAfter, true);
                    } else {
                        handleLevelPassed();
                    }
                }
            }
        }
    }

    // ---------- 模式切换 ----------
    function setMode(mode) {
        state.mode = mode;
        $('btnLevelMode').classList.toggle('active', mode === 'level');
        $('btnFreeMode').classList.toggle('active', mode === 'free');
        renderGuide();
        focusInput();
    }

    $('btnLevelMode').addEventListener('click', function () { setMode('level'); });
    $('btnFreeMode').addEventListener('click', function () { setMode('free'); });

    // 开始第一关
    $('btnStartLevel').addEventListener('click', function () {
        if (state.stepIndex === 0) {
            state.stepIndex = 1;
            renderGuide();
        }
        focusInput();
    });

    // ---------- 通关弹窗"确定" ----------
    // 仅关闭弹窗：完成度与位置保持，四个练习组均为已完成状态，
    // 学生可通过组面板的"回退/重做"复习任意已完成的组，而非强制从第1关从头再做
    $('btnRestart').addEventListener('click', function () {
        finalOverlayEl.classList.add('hidden');
        if (finalClockTimer) { clearInterval(finalClockTimer); finalClockTimer = null; } // 停掉弹窗动态时钟
        renderGuide();
        focusInput();
    });

    // 显示标题开关切换后：更新引导高亮/输入锁，并把焦点还给输入行（对应 C# OnToggleValueChanged）
    showHeaderToggleEl.addEventListener('change', function () {
        updateHeaderGuide();
        focusInput();
    });

    // 点击终端任意空白处把光标放回当前输入行（不干扰用户选中文本）
    $('terminalPanel').addEventListener('click', function (e) {
        if (currentEditEl && window.getSelection().isCollapsed) {
            focusInput();
        }
    });

    // 页面任意按键都回到输入行（焦点丢失时）
    document.addEventListener('keydown', function (e) {
        if (!currentEditEl) return;
        var active = document.activeElement;
        if (active !== currentEditEl && !e.ctrlKey && !e.altKey && !e.metaKey) {
            var inOtherField = active &&
                active !== document.body &&
                active.tagName === 'INPUT';
            if (!inOtherField) {
                focusInput();
            }
        }
    });

    // 光标位置的其他变化来源：选区移动、窗口缩放
    document.addEventListener('selectionchange', updateCursor);

    // ---------- 启动 ----------
    applyLayout(); // 恢复用户上次拖动的栏宽（或默认值）
    buildTree();
    highlightCurrentDir();
    renderExplorer();
    renderGuide();
    createPromptLine();
    focusInput();
})();
