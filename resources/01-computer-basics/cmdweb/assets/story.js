// 剧情模式：「师兄的世界」——独立于关卡模式的剧情复习模块。
// 不修改关卡模式的任何源码（app.js/levels.js/fs.js 保持原样）；
// 仅引用共享的 CmdInterpreter（interpreter.js），并在 story.css 中定义剧情样式。
// 接线方式：运行时把顶栏的「自由练习」按钮节点替换为「剧情模式」
// （cloneNode 不复制监听器，因此自由练习的旧逻辑随旧节点一起失效），
// 其余 UI（剧情终端容器、线索板、结业证书）由本文件动态创建。

(function () {
    'use strict';

    function $(id) { return document.getElementById(id); }

    function loadStudentId() {
        try { return (localStorage.getItem('cmdsim.studentId') || '').trim(); } catch (e) { return ''; }
    }

    function loadLastStudentId() {
        try { return (localStorage.getItem('cmdsim.lastStudentId') || '').trim(); } catch (e) { return ''; }
    }

    function saveStudentId(id) {
        try {
            localStorage.setItem('cmdsim.studentId', id);
            localStorage.setItem('cmdsim.lastStudentId', id);
        } catch (e) { /* 忽略 */ }
    }

    // ---------- 剧情进度（每次进入剧情模式都从第 1 段全新开始，谜题参数重新随机） ----------
    var story = { act: 0 };

    // 随机密码字符串：口算无法得到，只有正确执行 add 后才由剧情输出揭晓
    var PWD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    function randomCode() {
        var s = '';
        for (var i = 0; i < 4; i++) {
            s += PWD_CHARS.charAt(Math.floor(Math.random() * PWD_CHARS.length));
        }
        return s;
    }

    function newSeed() {
        return {
            a: 10 + Math.floor(Math.random() * 90),
            b: 10 + Math.floor(Math.random() * 90),
            pwd: randomCode(),
            row: Math.floor(Math.random() * 4)
        };
    }

    // 生成一个与 seed.pwd 不同的随机干扰密码
    function randomCodeExcept(pwd) {
        var s = randomCode();
        while (s === pwd) s = randomCode();
        return s;
    }

    var ROW_NAMES = ['第一排', '第二排', '第三排', '第四排'];
    var seed = newSeed();
    var sum = seed.a + seed.b;
    var rowName = ROW_NAMES[seed.row];
    var studentId = loadStudentId();
    var active = false; // 剧情模式是否处于激活状态

    // ---------- 剧情文件系统（D: 师兄的 U 盘） ----------
    function node(type, name, parentPath, content) {
        var base = parentPath === 'D:' ? 'D:' :
            (parentPath.charAt(parentPath.length - 1) === '\\' ? parentPath.slice(0, -1) : parentPath);
        return {
            type: type, name: name, path: base + '\\' + name,
            date: '2026/10/12', time: '10:00',
            size: type === 'file' && content ? content.length : 0, // dir 输出需要字节数，缺失会显示 undefined
            content: content, children: type === 'dir' ? [] : undefined
        };
    }

    function addChild(parent, child) {
        child.parent = parent; // 与 fs.js 的 linkParents 一致：cd .. 靠 parent 指针回上一级
        parent.children.push(child);
        return child;
    }

    // 陷阱目录/文件：强化第21/24关所学的"文件不一定带后缀"（仅存在于剧情世界）
    function buildStoryFs() {
        var root = {
            type: 'dir', name: 'D:', path: 'D:\\',
            date: '2026/10/12', time: '09:55', children: []
        };
        var safe = addChild(root, node('dir', '保险箱', 'D:'));
        // 正确的密码目录（目录名 = add 算对后揭晓的随机密码字符串）
        var safeInner = addChild(safe, node('dir', seed.pwd, safe.path));
        addChild(safeInner, node('file', '线索2.txt', safeInner.path,
            '碎片二到手！\n\n第二段回忆锁在银行的金库里。\n我的东西放在「' + rowName + '」。\n—— 你的师兄'));
        // 干扰目录一：以"和数"命名的目录——口算出和就摸进来的学生会在这里碰壁
        var sumDir = addChild(safe, node('dir', String(sum), safe.path));
        addChild(sumDir, node('file', '便签.txt', sumDir.path,
            '一张便签：\n口算就能得出的和，怎么会是密码呢？\n用 add 让终端算一次，仔细看它的输出。'));
        // 干扰目录二：随机乱码目录
        var decoyDir = addChild(safe, node('dir', randomCodeExcept(seed.pwd), safe.path));
        addChild(decoyDir, node('file', '旧磁带.txt', decoyDir.path,
            '一盘旧磁带，标签已经模糊不清，什么线索也没有。'));
        addChild(safe, node('file', '使用说明.txt', safe.path,
            '保险箱使用说明：只有以真正密码命名的格子里才放着东西。'));
        var bank = addChild(root, node('dir', '银行', 'D:'));
        addChild(bank, node('file', '大厅公告.txt', bank.path,
            '大厅公告：进入金库请从银行内部前往，每一层都请用 dir 确认路径。'));
        var vault = addChild(bank, node('dir', '金库', bank.path));
        addChild(vault, node('file', 'report', vault.path,
            '金柜登记表：师兄的东西只放在其中一个柜排。'));
        var reportDoc = addChild(vault, node('dir', 'report.doc', vault.path));
        addChild(reportDoc, node('file', '登记表.txt', reportDoc.path,
            'report.doc 是目录不是文件——这种陷阱你在练习里见过。'));
        // 四个柜排：一个正确，其余为干扰排（各放干扰文件）
        ROW_NAMES.forEach(function (name) {
            var rowDir = addChild(vault, node('dir', name, vault.path));
            if (name === rowName) {
                addChild(rowDir, node('file', '线索4.txt', rowDir.path,
                    '碎片四到手！\n\n最后一段回忆，是一幅画。\n师兄的招牌画名字叫 lion。\n试试：draw lion\n画里写着最后一个秘密的去处。\n\n—— 你的师兄'));
            } else {
                addChild(rowDir, node('file', '杂物箱.txt', rowDir.path,
                    '这个柜排里只有别人的旧杂物——线索不在这里。'));
            }
        });
        var junk = addChild(root, node('dir', '杂货间', 'D:'));
        addChild(junk, node('file', '旧手套.txt', junk.path,
            '一只旧手套。另一只去哪儿了？……大概随剧情走吧。'));
        var ending = addChild(root, node('dir', '结局', 'D:'));
        addChild(ending, node('file', 'ending.py', ending.path,
            "print('==================================')\nprint('   剧情复习 · 五段回忆全部找齐！')\nprint('==================================')\nprint('   dir、cd、type、add、draw、python ……')\nprint('   你用一整个课程学会的命令，拼出了这段故事。')\nprint('   —— 永远支持你的师弟师妹们的师兄')"));
        addChild(root, node('file', '信.txt', 'D:',
            '这是师兄留给你的信：\n\n当你读到它，说明你已经找到这台旧机器——了不起！\n这台 D 盘是我的旧 U 盘，里面藏着我大学的五段回忆。\n\n五段回忆对应五张碎片，用你学过的命令把它们一一找回。\n\n第一段：我的保险箱。密码锁在两个数的计算里：\n\n    ' + seed.a + ' 和 ' + seed.b + '\n\n用 add 让终端替你算一算——真正的密码不写在信里，算对的时候它自然会现身。\n\n—— 你的师兄'));
        return root;
    }

    var storyFs = buildStoryFs();
    var interp = new CmdInterpreter(storyFs);
    interp.currentDir = interp.findDirectory('D:\\');

    // ---------- 六步文案（五个碎片 + add 揭晓密码的中间步） ----------
    // 步序：0 type信 → 1 add（揭晓密码，无碎片）→ 2 cd 密码目录 → 3 type线索4 → 4 draw lion → 5 python 结局脚本
    var FRAGMENTS = ['第一段 · 师兄的信', '第二段 · 保险箱', '第三段 · 金库', '第四段 · 招牌画', '第五段 · 结局'];
    // 各碎片点亮的时机：碎片i 在 story.act 达到对应步数时点亮
    var FRAG_AT_ACT = [1, 3, 4, 5, 6];
    var STEP_FRAG = [0, -1, 1, 2, 3, 4]; // 步 → 碎片（-1 = 该步不点亮碎片）
    var ACT_DONE = [
        ['【碎片一 · 师兄的信】', '第一段回忆找回了。信里那两个数……用 add 算一算，密码就藏在命令的输出里。'],
        ['【碎片二 · 保险箱】', '保险箱打开！里面有一份 线索2.txt——用 type 读一读，银行的路就在里面。'],
        ['【碎片三 · 金库】', '线索4 到手。师兄的招牌画……试试画lion。'],
        ['【碎片四 · 招牌画】', '画里写着最后的去处：去「结局」目录，找到一个 python 脚本并运行它。'],
        ['【碎片五 · 结局】', '五段回忆，全部找齐。']
    ];
    // 当前步的提示（随每次进入时重新随机的谜题参数动态生成）
    function actHint() {
        return [
            'dir 看看 U 盘，然后 type 信.txt 读师兄的信',
            '信里有两个数——用 add 算一算，仔细看命令的输出',
            '保险箱里藏着一个以密码命名的目录——dir 保险箱 看看，用 cd 进去或直接 dir 都能查看线索',
            'type 线索2.txt 读银行路线',
            'cd 银行\\金库\\' + rowName + '，然后 type 线索4.txt',
            'draw lion，然后去「结局」目录里找到那个 .py 脚本并运行'
        ];
    }

    // 序幕（每次进入剧情模式都会打印，明确第 1 段的任务）
    function prologue() {
        return [
            '【师兄的世界】',
            'D 盘已挂载。这是上一届师兄留下的 U 盘。',
            '五段回忆化作五张碎片，散落在目录之间。',
            '第 1 段：师兄的信就在 U 盘里——用 dir 找到它，然后 type 读一读。',
            '（左边的线索板会记下你找回的每一片。）'
        ];
    }

    var LION_ART = [
        '   ,%%%%%%,',
        ' ,%%/\\%%%%/\\%%',
        ',%%%\\c "" J/%%%',
        "'%` %%%% o %%%",
        '  `%%%%%%%%%\'',
        "     ''  ''",
        '~ 碎片五的位置 ~',
        '在「结局」目录里有一个 python 脚本，',
        '运行它，就到结局。'
    ];

    // ---------- 动态创建剧情 UI（不改动 index.html 关卡模式结构） ----------
    var outputEl = document.getElementById('storyOutput');

    // 学号条 + 线索板挂进左栏
    var clueBoard = document.createElement('div');
    clueBoard.id = 'clueBoard';
    clueBoard.className = 'hidden';
    clueBoard.innerHTML =
        '<div id="storyStudent" class="story-student"></div>' +
        '<div id="fragmentList"></div>' +
        '<div id="clueHint"></div>';
    document.getElementById('guidePanel').appendChild(clueBoard);

    // 块状光标（复用 style.css 的 #terminalCursor 视觉样式，元素独立于主终端）
    var cursorEl = document.createElement('span');
    cursorEl.id = 'storyCursor';
    cursorEl.className = 'hidden';
    outputEl.appendChild(cursorEl);

    // ---------- 终端 ----------
    var currentEditEl = null;
    var currentPathEl = null;
    var history = [];
    var historyPos = 0;

    function scrollBottom() { outputEl.scrollTop = outputEl.scrollHeight; }

    function addLines(lines, isErr) {
        lines.forEach(function (l) {
            var div = document.createElement('div');
            div.className = 'term-line' + (isErr ? ' term-error' : '');
            div.textContent = l;
            outputEl.appendChild(div);
        });
        scrollBottom();
    }

    function addStory(lines) {
        lines.forEach(function (l) {
            var div = document.createElement('div');
            div.className = 'term-line story-line';
            div.textContent = l;
            outputEl.appendChild(div);
        });
        scrollBottom();
    }

    function createPrompt() {
        var line = document.createElement('div');
        line.className = 'term-input-line';
        currentPathEl = document.createElement('span');
        currentPathEl.className = 'echo-path';
        currentPathEl.textContent = interp.currentDir.path + '>';
        currentEditEl = document.createElement('span');
        currentEditEl.className = 'term-input-edit';
        currentEditEl.contentEditable = 'true';
        currentEditEl.spellcheck = false;
        // 阻止按键冒泡到关卡模式的 document 级监听（两个终端互不抢焦点）
        currentEditEl.addEventListener('keydown', function (e) {
            e.stopPropagation();
            onKeydown(e);
        });
        currentEditEl.addEventListener('input', updateCursor);
        currentEditEl.addEventListener('keyup', updateCursor);
        currentEditEl.addEventListener('click', updateCursor);
        line.appendChild(currentPathEl);
        line.appendChild(currentEditEl);
        outputEl.appendChild(line);
        scrollBottom();
        focusInput();
    }

    function freezeLine(input) {
        var line = currentEditEl.parentElement;
        line.classList.remove('term-input-line');
        line.classList.add('term-echo');
        line.textContent = '';
        var p = document.createElement('span');
        p.className = 'echo-path';
        p.textContent = currentPathEl.textContent;
        line.appendChild(p);
        line.appendChild(document.createTextNode(input));
        currentEditEl = null;
        currentPathEl = null;
    }

    // ---------- 块状光标 ----------
    function updateCursor() {
        if (!active || !currentEditEl) {
            cursorEl.classList.add('hidden');
            return;
        }
        var rect = null;
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && currentEditEl.contains(sel.anchorNode)) {
            var range = sel.getRangeAt(0).cloneRange();
            range.collapse(true);
            var rects = range.getClientRects();
            if (rects.length > 0) rect = rects[0];
        }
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
        cursorEl.style.left = (rect.left - box.left + outputEl.scrollLeft) + 'px';
        cursorEl.style.top = (rect.top - box.top + outputEl.scrollTop) + 'px';
        cursorEl.style.height = (rect.height || 20) + 'px';
        cursorEl.classList.remove('hidden');
    }

    function placeCaretEnd(el) {
        el.focus();
        var sel = window.getSelection();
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
        updateCursor();
        setTimeout(function () {
            if (document.activeElement !== el) el.focus();
            placeCaretEndSync(el);
            updateCursor();
        }, 0);
    }

    function placeCaretEndSync(el) {
        var sel = window.getSelection();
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
        if (!active || !currentEditEl) return;
        placeCaretEnd(currentEditEl);
    }

    // 点击终端任意处把光标放回输入行（后注册，覆盖关卡模式的同名聚焦行为）
    document.getElementById('terminalPanel').addEventListener('click', function (e) {
        if (active && currentEditEl && window.getSelection().isCollapsed) focusInput();
    });

    // ---------- 剧情状态机 ----------
    function completeStep(s, extraLines) {
        story.act = s + 1;
        renderFragments();
        if (STEP_FRAG[s] >= 0) addStory(ACT_DONE[STEP_FRAG[s]]);
        if (extraLines) addStory(extraLines);
        if (story.act === 6) showCertificate();
    }

    function onCommandDone(tokens) {
        var t0 = tokens[0];
        var arg = tokens[1] || '';
        if (story.act === 0 && t0 === 'type') {
            var f = interp.findFile(arg);
            if (f && f.name === '信.txt') {
                completeStep(0, ['（信里的两个数……用 add 算一算——密码不是口算的那个和，算对之后自会现身。）']);
            }
        } else if (story.act === 1 && t0 === 'add') {
            var n1 = parseInt(tokens[1], 10), n2 = parseInt(tokens[2], 10);
            if ((n1 === seed.a && n2 === seed.b) || (n1 === seed.b && n2 === seed.a)) {
                completeStep(1, [
                    '滴——保险箱的电子锁亮了！',
                    '屏幕上浮现出真正的密码：' + seed.pwd,
                    '（去 保险箱 看看，哪个目录在用它命名？）'
                ]);
            }
        } else if (story.act === 2 && (t0 === 'cd' || t0 === 'type')) {
            // cd 进密码目录，或直接 dir/type 密码目录里的线索，两条路都算找到碎片二
            if (t0 === 'cd') {
                if (interp.currentDir.path === 'D:\\保险箱\\' + seed.pwd) {
                    completeStep(2, ['（箱子里有一份 线索2.txt——type 读一读。）']);
                }
            } else {
                var f1 = interp.findFile(arg);
                if (f1 && f1.name === '线索2.txt') {
                    completeStep(2, ['（碎片二到手——它就在保险箱的密码目录里。）']);
                }
            }
        } else if (story.act === 3 && t0 === 'type') {
            var f2 = interp.findFile(arg);
            if (f2 && f2.name === '线索4.txt') {
                completeStep(3, ['（师兄的招牌画……试试画lion。）']);
            }
        } else if (story.act === 5 && t0 === 'python') {
            var pf = interp.findFile(arg);
            if (pf && pf.name === 'ending.py') {
                completeStep(5, null);
            }
        }
    }

    function storyDraw(name) {
        if (name === 'lion') {
            addLines(LION_ART, false);
            if (story.act === 4) {
                completeStep(4, ['（画上写着：去「结局」目录，那里有一个 python 脚本在等你——运行它。）']);
            } else {
                addStory(['（师兄的招牌画。它会在该出现的时候给你指引。）']);
            }
        } else if (!name) {
            addLines(['draw用法：draw 名称。这台 U 盘里只有师兄的招牌画。'], false);
        } else {
            addLines(['draw还画不了你要的图案'], false);
        }
    }

    // ---------- 命令提交 ----------
    function submit(input) {
        freezeLine(input);
        var trimmed = input.trim();
        if (trimmed === '') { createPrompt(); focusInput(); return; }
        history.push(input);
        historyPos = history.length;

        var tokens = trimmed.split(/\s+/);

        if (tokens[0] === 'draw') {
            storyDraw(tokens[1]);
            createPrompt();
            focusInput();
            return;
        }

        var result = interp.interpret(input, false);
        if (result.clearScreen) {
            outputEl.innerHTML = '';
            outputEl.appendChild(cursorEl); // 光标元素重新挂回
            cursorEl.classList.add('hidden');
        } else {
            addLines(result.response, result.resultType === 1);
        }
        onCommandDone(tokens);
        createPrompt();
        focusInput();
    }

    function onKeydown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            var input = currentEditEl ? currentEditEl.textContent.replace(/\u00A0/g, ' ') : '';
            submit(input);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (historyPos > 0) {
                historyPos -= 1;
                currentEditEl.textContent = history[historyPos];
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
        }
    }

    // ---------- 线索板 ----------
    function renderFragments() {
        var list = $('fragmentList');
        list.innerHTML = '';
        FRAGMENTS.forEach(function (name, i) {
            var lit = story.act >= FRAG_AT_ACT[i];
            var div = document.createElement('div');
            div.className = 'fragment' + (lit ? ' lit' : '');
            div.textContent = (lit ? '✓ ' : '· ') + name;
            list.appendChild(div);
        });
        var hint = $('clueHint');
        hint.textContent = '当前提示：' + (story.act < 6 ? actHint()[story.act] : '全部找齐！点击"重新开始剧情"可再玩一次。');
    }

    // ---------- 结业证书 ----------
    function showCertificate() {
        var now = new Date();
        var pad2 = function (x) { return (x < 10 ? '0' : '') + x; };
        var time = now.getFullYear() + '/' + pad2(now.getMonth() + 1) + '/' + pad2(now.getDate()) +
            ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
        $('certMeta').textContent =
            '学号：' + (loadStudentId() || '未填写') + '　剧情完成时间：' + time;
        $('storyCertificate').classList.remove('hidden');
    }

    $('btnStoryRestart').addEventListener('click', restartStory);
    $('certBack').addEventListener('click', function () {
        $('storyCertificate').classList.add('hidden');
        focusInput();
    });

    // 重新开始剧情：重置进度并重新随机生成谜题参数
    function restartStory() {
        startFreshStory();
        outputEl.innerHTML = '';
        outputEl.appendChild(cursorEl);
        cursorEl.classList.add('hidden');
        createPrompt();
        addStory(prologue());
        addStory(['（谜题参数已重新生成——这次的数字、密码和柜排都不一样了。）']);
        $('storyCertificate').classList.add('hidden');
        focusInput();
    }

    // ---------- 学号登记（剧情进度与学号绑定；复用主页面共享浮层 #idPromptOverlay，提交由 app.js 的监听器处理） ----------
    function updateStudentDisplay() {
        $('storyStudent').textContent = '学号：' + (loadStudentId() || '未填写');
    }

    function onIdSubmitted() {
        updateStudentDisplay();
        focusInput();
    }

    $('studentIdOk').addEventListener('click', onIdSubmitted);
    $('studentIdInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') setTimeout(onIdSubmitted, 0); // 让 app.js 的提交通知先执行
    });

    function openIdPromptIfNeeded() {
        if (loadStudentId()) return;
        $('idPromptOverlay').classList.remove('hidden');
        $('studentIdInput').value = loadLastStudentId(); // 预填上次学号
        $('studentIdError').classList.add('hidden');
        setTimeout(function () {
            $('studentIdInput').focus();
            $('studentIdInput').select();
        }, 0);
    }

    // ---------- 剧情入口（通关弹窗的「进入剧情复习」按钮；元素缺失时跳过绑定） ----------
    var storyBtn = $('btnStory');
    if (storyBtn) {
        storyBtn.addEventListener('click', function () {
            enterStoryMode();
            var overlay = $('finalOverlay');
            if (overlay) overlay.classList.add('hidden'); // 关闭通关弹窗，露出剧情界面
            focusInput();
        });
    }

    // ---------- 模式切换（由「剧情模式」按钮触发；「关卡模式」按钮由 app.js 处理） ----------
    var LEVEL_IDS = ['stepBadge', 'progressBar', 'btnStartLevel', 'btnResetLevel', 'guideText', 'studentIdBar'];
    var LEVEL_TITLE = '关卡指引';
    var STORY_TITLE = '剧情线索板';
    var LEVEL_TERM_TITLE = '终端 Terminal';
    var STORY_TERM_TITLE = '师兄的 U 盘 · D:';

    // 全新开局：重新随机谜题参数、重建 D 盘文件系统、进度归零
    function startFreshStory() {
        seed = newSeed();
        sum = seed.a + seed.b;
        rowName = ROW_NAMES[seed.row];
        storyFs = buildStoryFs();
        interp = new CmdInterpreter(storyFs);
        interp.currentDir = interp.findDirectory('D:\\');
        story = { act: 0 };
        renderFragments();
    }

    function enterStoryMode() {
        document.body.classList.add('story-mode');
        var bar = document.getElementById('terminalBar');
        bar.getElementsByTagName('span')[0].textContent = STORY_TERM_TITLE;
        document.querySelector('#guidePanel .panel-title').textContent = STORY_TITLE;
        document.getElementById('showHeaderWrap').style.display = 'none'; // 显示标题是关卡模式 C 盘的功能
        LEVEL_IDS.forEach(function (id) { var el = $(id); if (el) el.style.display = 'none'; });
        $('clueBoard').classList.remove('hidden');
        $('terminalOutput').classList.add('hidden');
        $('storyOutput').classList.remove('hidden');
        $('btnFreeMode').classList.add('active'); // 该按钮已被接管为「剧情模式」（id 保持不变）
        $('btnLevelMode').classList.remove('active');
        updateStudentDisplay();
        // 网格收缩为：线索板 | 终端
        var cols = document.getElementById('mainGrid').style.gridTemplateColumns.split(/\s+/);
        document.getElementById('mainGrid').style.gridTemplateColumns = cols[0] + ' 6px 1fr';
        ['treePanel', 'vtreePanel'].forEach(function (id) { $(id).style.display = 'none'; });
        active = true;
        // 每次进入剧情模式都从第 1 段全新开始（谜题参数重新随机）：
        // 清空上次会话的终端历史并重建提示符行（路径取自新 interp 的当前目录）
        outputEl.innerHTML = '';
        outputEl.appendChild(cursorEl);
        cursorEl.classList.add('hidden');
        startFreshStory();
        createPrompt();
        openIdPromptIfNeeded(); // 未登记学号时弹出登记浮层
        addStory(prologue());
    }

    function exitStoryMode() {
        active = false;
        document.body.classList.remove('story-mode');
        document.getElementById('terminalBar').getElementsByTagName('span')[0].textContent = LEVEL_TERM_TITLE;
        document.querySelector('#guidePanel .panel-title').textContent = LEVEL_TITLE;
        document.getElementById('showHeaderWrap').style.display = '';
        LEVEL_IDS.forEach(function (id) { var el = $(id); if (el) el.style.display = ''; });
        $('clueBoard').classList.add('hidden');
        $('terminalOutput').classList.remove('hidden');
        $('storyOutput').classList.add('hidden');
        ['treePanel', 'vtreePanel'].forEach(function (id) { $(id).style.display = ''; });
        updateCursor(); // 剧情终端已隐藏，光标一并隐藏
        // 恢复关卡模式的完整网格（app.js 监听 resize 并按其栏宽设置重建）
        window.dispatchEvent(new Event('resize'));
    }

    // ---------- 接管「自由练习」按钮为「剧情模式」 ----------
    // cloneNode 不复制监听器：自由练习的旧逻辑随旧节点一起失效，关卡模式代码零改动。
    // 注意保留原 id（btnFreeMode）：app.js 的 setMode() 通过该 id 维护两个模式按钮的
    // active 状态，若改 id 会导致切回关卡模式时拿到 null 而崩溃。
    (function takeoverFreeModeButton() {
        var oldBtn = document.getElementById('btnFreeMode');
        if (!oldBtn) return;
        var btn = oldBtn.cloneNode(true);
        btn.title = '进入「师兄的世界」剧情复习';
        btn.textContent = '剧情模式';
        oldBtn.parentNode.replaceChild(btn, oldBtn);
        btn.addEventListener('click', function () {
            if (active) return;
            enterStoryMode();
        });
        // 「关卡模式」按钮：app.js 的 setMode 已恢复关卡 UI；这里负责隐藏剧情 UI
        document.getElementById('btnLevelMode').addEventListener('click', function () {
            if (!active) return;
            exitStoryMode();
        });
    })();

    // ---------- 启动 ----------
    renderFragments();
    createPrompt(); // 页面加载时剧情终端隐藏，不抢主终端焦点（active=false 时 focusInput 直接返回）
    updateCursor();
})();
