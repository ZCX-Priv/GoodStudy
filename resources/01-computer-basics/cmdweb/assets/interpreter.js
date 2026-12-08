// 命令解释器
// 逐句对应 Unity 项目 Interpreter.cs 的 Interpret() / FindDirectory() / FindFile()
// 纯逻辑，不依赖 DOM，可在 node 中用于自动化测试

// 错误提示文案（与 C# 中 m_strCodeWrong* 系列一致）
const MSG_WRONG_PATH = '嗨，系统里没有你输的这个路径';
const MSG_WRONG_CMD = '嗨，系统里还没有你想执行的这个命令';
const MSG_SLASH = '路径错误：Windows系统的路径上下级分隔符号是反斜杠(\\)，而不是斜杠(/).';
const MSG_DRAW_USAGE = 'draw用法错误，缺少参数，例如draw cat';
const MSG_DRAW_UNKNOWN = 'draw还画不了你要的图案';
const MSG_ADD_USAGE = 'add用法错误，参数为两个整数，例如add 2 3';
const MSG_TYPE_USAGE = 'type用法错误：参数需带上文本文件路径，例如type example.txt';

// draw 命令的 ASCII 图案（与 C# 中逐行一致）
const DRAW_PICS = {
    dog: [
        '   _=,_',
        'o_/6 /#\\',
        '\\__ |##/',
        " ='|--\\",
        "   /   #'-.",
        "   \\#|_   _'-. /",
        '    |/ \\_( # |" ',
        '   C/ ,--___/'
    ],
    cat: [
        '                  _..',
        " /}_{\\           /.-'",
        "( a a )-.___...-'/",
        '==._.==         ;',
        '     \\ i _..._ /,',
        '     {_;/   {_//'
    ],
    fish: [
        '      /`·.¸',
        '     /¸...¸`:·',
        ' ¸.·´  ¸   `·.¸.·´)',
        ': © ):´;      ¸  {',
        ' `·.¸ `·  ¸.·´\\`·¸)',
        '     `\\\\´´\\¸.·´'
    ],
    car: [
        '      .--------.',
        ' ____/_____|___ \\___',
        'O    _   - |   _   ,*',
        "'--(_)-------(_)--'"
    ],
    yn: [
        ' ___   _                    __   ___   _ ',
        '|_ _| | |    _____   _____  \\ \\ / / \\ | |',
        ' | |  | |   / _ \\ \\ / / _ \\  \\ V /|  \\| |',
        ' | |  | |__| (_) \\ V /  __/   | | | |\\  |',
        '|___| |_____\\___/ \\_/ \\___|   |_| |_| \\_|'
    ]
};

function CmdInterpreter(rootDirectory) {
    this.root = rootDirectory;
    this.currentDir = this.findDirectory('C:\\docs'); // 初始当前目录指向docs目录（对应C# Awake）
}

// 解析目录路径，支持绝对路径(C:开头)、相对路径、..上一级
// 对应 C# FindDirectory()
CmdInterpreter.prototype.findDirectory = function (strDirPath) {
    // 如果路径以路径分隔符结尾，则删除最后的这个符号
    if (strDirPath.charAt(strDirPath.length - 1) === '\\') {
        strDirPath = strDirPath.slice(0, strDirPath.length - 1);
    }

    var pathParts = strDirPath.split('\\');

    var node;
    if (/^[A-Za-z]:$/.test(pathParts[0])) {
        // 路径从盘符开始写起（关卡模式 C: / 剧情模式 D:），说明是绝对路径，则从根目录开始寻找
        node = this.root;
        pathParts = pathParts.slice(1);
    } else {
        // 相对路径，从当前工作目录开始寻找
        node = this.currentDir;
    }

    for (var i = 0; i < pathParts.length; i++) {
        var part = pathParts[i];
        if (part === '..') {
            // 上一级目录；已在根目录时保持根目录
            node = node.parent || this.root;
        } else {
            var next = null;
            var children = node.children || [];
            for (var j = 0; j < children.length; j++) {
                if (children[j].type === 'dir' && children[j].name === part) {
                    next = children[j];
                    break;
                }
            }
            if (!next) return null;
            node = next;
        }
    }
    return node;
};

// 深度收集目录下的所有文件（对应 C# 的 Descendants("f")，是递归查找）
CmdInterpreter.prototype.findAllFiles = function (dirNode) {
    var out = [];
    var children = dirNode.children || [];
    for (var i = 0; i < children.length; i++) {
        if (children[i].type === 'file') {
            out.push(children[i]);
        } else {
            out = out.concat(this.findAllFiles(children[i]));
        }
    }
    return out;
};

// 对应 C# FindFile()：目录部分用 FindDirectory 解析，文件名在该目录子树内递归查找
CmdInterpreter.prototype.findFile = function (strFilePath) {
    var idx = strFilePath.lastIndexOf('\\');
    var sDirectoryName = idx >= 0 ? strFilePath.slice(0, idx) : '';
    var sFileName = idx >= 0 ? strFilePath.slice(idx + 1) : strFilePath;

    var dirNode = sDirectoryName !== '' ? this.findDirectory(sDirectoryName) : this.currentDir;
    if (!dirNode) return null;

    var files = this.findAllFiles(dirNode);
    for (var i = 0; i < files.length; i++) {
        if (files[i].name === sFileName) return files[i];
    }
    return null;
};

// 简单加减法表达式求值：'2 + 3' → 5；无法解析返回 null
function evalSimpleExpr(expr) {
    var tokens = expr.trim().split(/\s+/);
    if (tokens.length % 2 === 0) return null; // 必须是 数字 运算符 数字 ... 的奇数个token
    var value = parseLong(tokens[0]);
    if (value === null) return null;
    for (var i = 1; i + 1 < tokens.length; i += 2) {
        var op = tokens[i];
        var n = parseLong(tokens[i + 1]);
        if (n === null || (op !== '+' && op !== '-')) return null;
        value = op === '+' ? value + n : value - n;
    }
    return value;
}

// 去掉字符串两侧的成对引号
function stripQuotes(s) {
    if (s.length >= 2 && ((s.charAt(0) === '"' && s.charAt(s.length - 1) === '"') ||
        (s.charAt(0) === "'" && s.charAt(s.length - 1) === "'"))) {
        return s.slice(1, -1);
    }
    return s;
}

// 模拟运行 Python 脚本：逐行执行 print(...)，输出运行结果（而非源码）
CmdInterpreter.prototype.runPython = function (content) {
    var out = [];
    var lines = content.split('\\n'); // 文件内容里的 \n 是字面两个字符（与 type 显示一致）
    for (var i = 0; i < lines.length; i++) {
        var m = /^print\((.*)\)\s*;?$/.exec(lines[i].trim());
        if (!m) continue; // 非 print 行忽略
        var arg = m[1].trim();
        // 整体被成对引号包裹 → 纯字符串；否则按第一个逗号分成 字符串, 表达式
        var wholeQuoted = arg.length >= 2 && (arg.charAt(0) === '"' || arg.charAt(0) === "'") &&
            arg.charAt(arg.length - 1) === arg.charAt(0);
        var comma = arg.indexOf(','); // 教学脚本内字符串不含逗号，按第一个逗号分隔
        if (wholeQuoted) {
            out.push(stripQuotes(arg));
        } else if (comma >= 0) {
            // print("文本", 表达式) → 文本 + 表达式求值
            var label = stripQuotes(arg.slice(0, comma).trim());
            var value = evalSimpleExpr(arg.slice(comma + 1));
            out.push(label + (value === null ? arg.slice(comma + 1).trim() : ' ' + value));
        } else {
            var v = evalSimpleExpr(arg);
            out.push(v === null ? arg : String(v));
        }
    }
    return out;
};

// 整数判断（对应 C# long.TryParse，只接受可选负号的纯数字）
function parseLong(s) {
    if (!/^-?\d+$/.test(s)) return null;
    return parseInt(s, 10);
}

// 执行一条用户命令
// userInput: 用户输入的原始字符串
// showHeader: "显示标题"开关（对应 C# isShowHeader.isOn）
// 返回 { resultType: 0成功/1失败, response: [每行输出], dirChanged: 是否切换了目录 }
CmdInterpreter.prototype.interpret = function (userInput, showHeader) {
    var result = { resultType: 0, response: [], dirChanged: false };

    var strTrimUserInput = userInput.trim();
    var args = strTrimUserInput.split(/\s+/); // 对应 C# string.Split()，按空白切分并丢弃空项

    // ---------- dir ----------
    if (args[0] === 'dir') {
        var path;
        if (args.length === 1) {
            // 没有带参数，则查看当前目录
            path = this.currentDir.path;
        } else {
            path = args[1];
        }

        if (path.indexOf('/') >= 0) {
            result.resultType = 1;
            result.response.push(MSG_SLASH);
            return result;
        }

        var xeWorkingDir = this.findDirectory(path);
        if (!xeWorkingDir) {
            result.resultType = 1;
            result.response.push(MSG_WRONG_PATH);
            return result;
        }

        result.response.push(path); // 首行回显路径（对应 C# responseStr = path）

        if (showHeader) {
            result.response.push('最近修改日期  最近修改时间   类型    文件大小   文件或目录名');
        }

        var childElements = xeWorkingDir.children || [];
        for (var i = 0; i < childElements.length; i++) {
            var el = childElements[i];
            var typeStr = '     ';
            var filesizeStr = '   ';
            if (el.type === 'dir') typeStr = '<DIR>';
            if (el.type === 'file') filesizeStr = String(el.size);
            result.response.push(
                el.date + '       ' + el.time + '         ' + typeStr + '         ' + filesizeStr + '       ' + el.name
            );
        }
        return result;
    }

    // ---------- cd ----------
    if (args[0] === 'cd') {
        var cdPath;
        if (args.length === 1) {
            // 没有带参数，则保持当前目录
            cdPath = this.currentDir.path;
        } else {
            cdPath = args[1];
        }

        if (cdPath.indexOf('/') >= 0) {
            result.resultType = 1;
            result.response.push(MSG_SLASH);
            return result;
        }

        var cdTarget = this.findDirectory(cdPath);
        if (cdTarget) {
            this.currentDir = cdTarget;
            result.dirChanged = true;
            // 注意：C# 中 cd 成功时不输出任何内容
        } else {
            result.resultType = 1;
            result.response.push(MSG_WRONG_PATH);
        }
        return result;
    }

    // ---------- type ----------
    if (args[0] === 'type') {
        if (args.length === 1) {
            result.resultType = 1;
            result.response.push(MSG_TYPE_USAGE);
            return result;
        }

        var strFilePath = args[1];
        if (strFilePath.indexOf('/') >= 0) {
            result.resultType = 1;
            result.response.push(MSG_SLASH);
            return result;
        }

        var xeFile = this.findFile(strFilePath);
        if (xeFile) {
            result.response.push(xeFile.content);
        } else {
            result.resultType = 1;
            result.response.push(MSG_WRONG_PATH);
        }
        return result;
    }

    // ---------- draw ----------
    if (args[0] === 'draw') {
        if (args.length === 1) {
            result.resultType = 1;
            result.response.push(MSG_DRAW_USAGE);
            return result;
        }

        var strPicName = args[1];
        if (DRAW_PICS[strPicName]) {
            result.response = result.response.concat(DRAW_PICS[strPicName]);
        } else {
            result.resultType = 1;
            result.response.push(MSG_DRAW_UNKNOWN);
            return result;
        }
        return result;
    }

    // ---------- add ----------
    if (args[0] === 'add') {
        if (args.length !== 3) {
            result.resultType = 1;
            result.response.push(MSG_ADD_USAGE);
            return result;
        }
        var addN1 = parseLong(args[1]);
        var addN2 = parseLong(args[2]);
        if (addN1 !== null && addN2 !== null) {
            result.response.push(String(addN1 + addN2));
        } else {
            result.resultType = 1;
            result.response.push(MSG_ADD_USAGE);
        }
        return result;
    }

    // ---------- sub ----------
    if (args[0] === 'sub') {
        if (args.length !== 3) {
            result.resultType = 1;
            result.response.push(MSG_ADD_USAGE); // 与C#一致：sub复用add的用法错误提示
            return result;
        }
        var subN1 = parseLong(args[1]);
        var subN2 = parseLong(args[2]);
        if (subN1 !== null && subN2 !== null) {
            result.response.push(String(subN1 - subN2));
        } else {
            result.resultType = 1;
            result.response.push(MSG_ADD_USAGE); // 与C#一致：sub复用add的用法错误提示
        }
        return result;
    }

    // ---------- cls ----------
    // 清屏命令：与真实 cmd 一致，清掉终端里的历史记录，本身没有任何输出（忽略多余参数）
    if (args[0] === 'cls') {
        result.clearScreen = true; // UI 收到此标记后清空终端历史
        return result;
    }

    // ---------- python ----------
    // 运行 .py 脚本：模拟执行其中的 print 语句（支持字符串与简单加减法表达式）
    if (args[0] === 'python') {
        if (args.length === 1) {
            result.resultType = 1;
            result.response.push('python用法错误：参数需带上.py脚本路径，例如python C:\\docs\\hello.py');
            return result;
        }

        var pyPath = args[1];
        if (pyPath.indexOf('/') >= 0) {
            result.resultType = 1;
            result.response.push(MSG_SLASH);
            return result;
        }

        var pyFile = this.findFile(pyPath);
        if (!pyFile) {
            result.resultType = 1;
            result.response.push(MSG_WRONG_PATH);
            return result;
        }
        if (!/\.py$/i.test(pyFile.name)) {
            result.resultType = 1;
            result.response.push('python只能运行.py脚本文件');
            return result;
        }

        result.response = result.response.concat(this.runPython(pyFile.content));
        return result;
    }

    // ---------- secret ----------
    // 隐藏彩蛋命令（由 cool.txt 的内容与通关结语指引发现，不列入 Tab 补全与命令清单）
    if (args[0] === 'secret') {
        result.response.push('🎉 你发现了隐藏彩蛋！');
        result.response.push('好奇心是学好命令行最好的老师，继续加油！');
        return result;
    }

    // ---------- hi ----------
    if (args[0] === 'hi') {
        result.response.push('欢迎使用！');
        return result;
    }

    // ---------- 未知命令 ----------
    // 与C#一致：resultType保持0，但不触发任何事件
    result.response.push(MSG_WRONG_CMD);
    return result;
};

if (typeof module !== 'undefined') module.exports = { CmdInterpreter: CmdInterpreter };
