// 关卡数据
// 文案按教学易读性优化编写（参考 Unity 项目 DescriptionManager.cs 的 StepList，非逐字照搬）；
// 判题规则（check 字段）与 Unity 版 OnCommandRun 的逻辑一一对应，不可随意改动。
//
// text  : 关卡引导文案，可用富文本标签：<color=red|green|yellow>、<b>
// check : 判题规则
//         { tokens: ['dir','private'], prompt: 'C:\\docs' }
//           - tokens 需与输入的参数逐个完全一致
//           - prompt 为执行命令时的工作目录（cd 命令取切换前的目录）
//         { first: 'hi' } 表示只比较第一个单词
//         { needHeader: true } 额外要求"显示标题"开关已勾选

// 构造 dir 输出样例行（与 interpreter.js 的 dir 输出列间距一致，用于"眼力考验"选择题）
function dirLine(date, time, isDir, size, name) {
    return date + '       ' + time + '         ' + (isDir ? '<DIR>' : '     ') + '         ' +
        (isDir ? '   ' : String(size)) + '       ' + name;
}

const STEPS = [
    {
        // 序号0：开场介绍
        text: `欢迎来到 Windows 命令行练习！

终端（Terminal）在 Windows 里也叫“命令行”（Command Line），这个窗口就是我们练习命令的地方。

使用要点：
1. 在光标闪烁处输入命令，注意拼写和大小写
2. 命令和参数之间用空格分隔
3. 按回车键执行，下方会显示执行结果

注意：后面的关卡中，有的会给出命令示范；有的只提出要求，需要你结合前面所学的知识，自己写出命令。

准备好了？点击上方“▶ 开始第 1 关”按钮！`,
        check: null
    },
    {
        text: `【目标】执行第一条命令，和终端打个招呼

请在光标闪烁处输入 <color=red><b>hi</b></color>，再按回车键。

提示：请先切换到英文输入法。`,
        check: { first: 'hi' }
    },
    {
        text: `【目标】认识画图命令 draw

请输入：<color=red><b>draw dog</b></color>

draw 可以在终端里画出 ASCII 字符图案，但它只认得有限的几种图案。`,
        check: { tokens: ['draw', 'dog'] }
    },
    {
        text: `【目标】理解“命令参数”

上一关命令里的 dog 是 draw 的<color=red><b>参数</b></color>：写在命令后面、用空格隔开，用来告诉命令具体做什么。参数变了，结果就变了。

请把参数换成 cat，画一只猫。`,
        check: { tokens: ['draw', 'cat'] }
    },
    {
        text: `【目标】练习：画一条鱼

请自己写出命令，画一条 fish。`,
        check: { tokens: ['draw', 'fish'] }
    },
    {
        text: `【目标】练习：画一辆车

请自己写出命令，画一辆 car。`,
        check: { tokens: ['draw', 'car'] }
    },
    {
        text: `【目标】练习：画出大字 yn

请自己写出命令，画出大字 yn。`,
        check: { tokens: ['draw', 'yn'] }
    },
    {
        text: `【目标】认识“历史记录”与 cls 清屏命令

每执行一条命令，屏幕上就多一行。光标永远闪烁在<color=green><b>最下面的新行</b></color>——新命令永远在这里输入；上面保留的都是<color=green><b>历史记录</b></color>（之前输入过的命令和它们的结果），不会再改动。

屏幕上内容太多？<color=green><b>cls</b></color> 来自英文 clear screen（清除屏幕），可以清空全部历史，只留下一个崭新的提示符。

请输入：<color=red><b>cls</b></color>，看看会发生什么。`,
        check: { tokens: ['cls'] }
    },
    {
        text: `【目标】学习加法命令 add

格式：add 数字1 数字2
注意：命令和数字之间、两个数字之间都要用空格分隔。

请输入：<color=red><b>add 1 2</b></color>，计算 1 加 2`,
        check: { tokens: ['add', '1', '2'] }
    },
    {
        text: `【目标】练习：算大一点的数

请用 add 命令计算 1234 + 5678。命令格式你已经学过了。`,
        check: { tokens: ['add', '1234', '5678'] }
    },
    {
        text: `【目标】学习减法命令 sub

格式：sub 被减数 减数
即用第 1 个参数减去第 2 个参数。

请输入：<color=red><b>sub 8 5</b></color>，计算 8 - 5`,
        check: { tokens: ['sub', '8', '5'] }
    },
    {
        text: `【目标】练习：减法

请用 sub 命令计算 9876 - 1234。`,
        check: { tokens: ['sub', '9876', '1234'] }
    },
    {
        text: `【目标】复习：清屏

练了这么多命令，屏幕上已经积累了不少历史记录。请自己写出命令，把屏幕清理干净，只留一个崭新的提示符。`,
        check: { tokens: ['cls'] }
    },
    {
        text: `【目标】复习

请再画一只小狗。`,
        check: { tokens: ['draw', 'dog'] }
    },
    {
        text: `【目标】练习：加法

请计算 11223344 + 223344。`,
        check: { tokens: ['add', '11223344', '223344'] }
    },
    {
        text: `【目标】练习：减法

请计算 1234 - 123456。

提示：减法的结果可以是负数。`,
        check: { tokens: ['sub', '1234', '123456'] }
    },
    {
        text: `【目标】认识真实 Windows 系统的 dir 命令

前面用的 hi、draw、add、sub 是本模拟器自创的教学命令，真实 Windows 里并没有。
<color=green><b>dir</b></color> 是 Windows 真实存在的命令，用来“列出目录的内容”。

请输入：<color=red><b>dir C:</b></color>

说明：
- C: 是 dir 的参数，表示列出 C 盘根目录的内容
- C 必须大写，冒号必须是英文冒号`,
        check: { tokens: ['dir', 'C:'] }
    },
    {
        text: `【目标】给 dir 的结果加上表头

dir 的输出是表格形式。请先勾选终端右上角的“<color=yellow><b>显示标题</b></color>”选项，再执行一遍：
（终端右上角正在闪烁的就是它——先点它打上勾，才能输入命令。）

请输入：<color=red><b>dir C:</b></color>`,
        check: { tokens: ['dir', 'C:'], needHeader: true }
    },
    {
        text: `【目标】用绝对路径查看子目录

先解释上一关的细节：真实 Windows 的 dir 命令<color=green><b>默认是没有标题行的</b></color>。勾选"显示标题"只是本模拟器的教学设计，为了让你直观体会——dir 的输出其实是一张<color=green><b>表格</b></color>，每一行数据就是一个文件或目录的基本属性：

<table>
名称 | 类型 | 大小 | 修改时间
docs | <DIR> | | 2026/10/08 09:08
hack | <DIR> | | 2026/10/09 09:09
cool.txt | | 820 | 2026/10/11 09:11
</table>

这就是刚才 dir C: 的结果：C 盘根目录下有 docs、hack 两个目录和 cool.txt 一个文件。标有 <DIR> 的是目录（没有文件大小），其余是文件。

想查看 docs 目录，不能只写 docs，要写它<color=green><b>从根目录出发的完整路径</b></color>（绝对路径）：C:\\docs

请输入：<color=red><b>dir C:\\docs</b></color>`,
        check: { tokens: ['dir', 'C:\\docs'] },
        // 执行 dir C:\docs 判题通过后，先做"目录内容"多选测验（含干扰项），全对才过关
        quizAfter: {
            dir: 'C:\\docs',
            // 正确项 = 该目录的真实子项且类型一致；干扰项 = 不在此目录 / 类型标错
            options: [
                { name: 'private', type: 'dir' },
                { name: 'cool.txt', type: 'dir' },
                { name: 'ok.txt', type: 'file' },
                { name: 'shoplist.txt', type: 'file' },
                { name: 'game', type: 'dir' },
                { name: 'hack', type: 'file' },
                { name: 'moretodo.txt', type: 'file' },
                { name: 'secret.txt', type: 'dir' },
                { name: 'hello.py', type: 'file' },
                { name: 'private', type: 'file' }
            ]
        }
    },
    {
        text: `【目标】练习：绝对路径

刚才看到，docs 目录里有 private、game 两个子目录，以及 ok.txt、moretodo.txt 两个文件。

请用绝对路径查看 hack 目录的内容。`,
        guide: 'tree', // 进入本关时先弹出目录树导览（大面积引导），点确定后才开始任务
        check: { tokens: ['dir', 'C:\\hack'] }
    },
    {
        text: `【目标】练习：更深的绝对路径

请用绝对路径列出 C:\\docs\\private\\more 目录的内容。`,
        // 进入本关（即第19关 dir C:\hack 正确通过并过关后）先做"目录内容"多选测验，答对才开始任务
        quizOnEnter: {
            dir: 'C:\\hack',
            options: [
                { name: 'docs', type: 'dir' },
                { name: 'moretodo.txt', type: 'file' },
                { name: 'docs', type: 'file' },
                { name: 'moretodo.txt', type: 'dir' },
                { name: 'private', type: 'file' },
                { name: 'ok.txt', type: 'dir' },
                { name: 'cool.txt', type: 'file' },
                { name: 'shoplist.txt', type: 'file' }
            ]
        },
        check: { tokens: ['dir', 'C:\\docs\\private\\more'] }
    },
    {
        text: `【目标】试一试：dir 不带参数

请只输入 <color=red><b>dir</b></color>，不带任何参数，看看列出了什么。`,
        // 进入本关（即第20关 dir C:\docs\private\more 正确通过并过关后）先做"目录内容"多选测验，
        // 答对后立即追加一道"别被名字骗了"的 dir 样例选择题（文件不一定带后缀），全对才开始任务
        quizOnEnter: {
            dir: 'C:\\docs\\private\\more',
            options: [
                { name: 'secret.txt', type: 'file' },
                { name: 'secret.txt', type: 'dir' },
                { name: 'shoplist.txt', type: 'file' },
                { name: 'ok.txt', type: 'dir' },
                { name: 'hello.py', type: 'file' },
                { name: 'hack', type: 'dir' },
                { name: 'cool.txt', type: 'file' },
                { name: 'game', type: 'dir' }
            ],
            extra: {
                sampleMulti: true,
                wide: true,
                title: '眼力考验 · 文件不一定带后缀',
                desc: '上面是另一个目录的 dir 输出结果。请勾选其中<b class="qz-green">真实存在</b>的内容——注意：文件不一定带后缀，带后缀的也不一定是文件，以类型 &lt;DIR&gt; 和字节数为准：',
                sample: [
                    dirLine('2026/10/08', '09:18', true, 0, 'photos'),
                    dirLine('2026/10/08', '09:19', false, 15, 'note'),
                    dirLine('2026/10/08', '09:20', true, 0, 'backup.old'),
                    dirLine('2026/10/08', '09:21', false, 1024, 'data.txt')
                ],
                options: [
                    { name: 'photos', type: 'dir', correct: true },
                    { name: 'note', type: 'file', correct: true },
                    { name: 'backup.old', type: 'dir', correct: true },
                    { name: 'data.txt', type: 'file', correct: true },
                    { name: 'photos', type: 'file' },
                    { name: 'note', type: 'dir' },
                    { name: 'backup.old', type: 'file' },
                    { name: 'music.mp3', type: 'file' }
                ]
            }
        },
        check: { tokens: ['dir'] }
    },
    {
        text: `【目标】用相对路径查看目录

刚才不带参数的 dir，列出的是<color=green><b>当前目录</b></color>的内容——就是提示符 > 左边显示的那个目录。现在当前目录是 C:\\docs。

从当前目录出发逐级往下写的路径，叫<color=green><b>相对路径</b></color>。要列出 C:\\docs\\private\\more，可以从 C:\\docs 出发，简写成 private\\more。

请输入：<color=red><b>dir private\\more</b></color>`,
        guide: 'prompt', // 进入本关时先弹出命令行提示符导览（大面积引导），点确定后才开始任务
        check: { tokens: ['dir', 'private\\more'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】理解相对路径与绝对路径

<color=green><b>相对路径</b></color>：从当前目录出发写起，如 private
<color=green><b>绝对路径</b></color>：从根目录 C: 出发写起，如 C:\\docs\\private，与当前目录无关

现在当前目录是 C:\\docs，请用相对路径列出 C:\\docs\\private 的内容：

请输入：<color=red><b>dir private</b></color>`,
        // 进入本关时先做填空题：第22关 dir private\more 查看目录的绝对路径（相对路径从提示符目录出发）
        quizOnEnter: {
            input: true,
            title: '想一想 · 上一关的 dir 查看的是哪个目录',
            desc: '第22关操作的命令行提示符与已输入的命令如下。请填空：这条 <b class="qz-yellow">dir private\\more</b> 命令查看的目录，它的<b class="qz-green">绝对路径</b>是什么？',
            sample: ['C:\\docs> dir private\\more'],
            errorText: '不对哦——提示符显示当前目录是 C:\\docs，相对路径 private\\more 是从哪里出发的呢？',
            answer: 'C:\\docs\\private\\more'
        },
        check: { tokens: ['dir', 'private'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】练习：相对路径

请用相对路径列出 game 目录的内容。`,
        // 进入本关时先做"dir 输出样例"选择题（强化：文件不一定带后缀），答对才开始任务
        quizOnEnter: {
            sampleMulti: true,
            wide: true,
            title: '眼力考验 · 再看一个目录',
            desc: '上面是另一个目录的 dir 输出结果。请勾选其中<b class="qz-green">真实存在</b>的内容——文件不一定带后缀，带后缀的也不一定是文件，以类型 &lt;DIR&gt; 和字节数为准：',
            sample: [
                dirLine('2026/10/09', '10:02', true, 0, 'songs'),
                dirLine('2026/10/09', '10:03', false, 2048, 'report'),
                dirLine('2026/10/09', '10:04', true, 0, 'report.doc'),
                dirLine('2026/10/09', '10:05', false, 88, 'temp')
            ],
            options: [
                { name: 'songs', type: 'dir', correct: true },
                { name: 'report', type: 'file', correct: true },
                { name: 'report.doc', type: 'dir', correct: true },
                { name: 'temp', type: 'file', correct: true },
                { name: 'songs', type: 'file' },
                { name: 'report', type: 'dir' },
                { name: 'temp', type: 'dir' },
                { name: 'photo.jpg', type: 'file' }
            ]
        },
        check: { tokens: ['dir', 'game'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】学习改变当前目录：cd 命令

<color=green><b>cd</b></color> 来自英文 change directory（改变目录），后面跟目标目录的路径。

请输入：<color=red><b>cd C:\\hack</b></color>

注意观察提示符 > 左边的当前目录发生了什么变化。`,
        check: { tokens: ['cd', 'C:\\hack'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】养成好习惯：进入新目录先 dir 看一看

cd 只是改变当前目录，本身不会有任何输出。

请输入：<color=red><b>dir</b></color>，看看 C:\\hack 里有什么。`,
        guide: 'quiz', // 进入本关时隐藏目录树，弹出"当前目录"小测，答对才恢复并开始任务
        check: { tokens: ['dir'], prompt: 'C:\\hack' }
    },
    {
        text: `【目标】用绝对路径返回

请用绝对路径回到 C:\\docs 目录。`,
        check: { tokens: ['cd', 'C:\\docs'], prompt: 'C:\\hack' }
    },
    {
        text: `【目标】练习：查看当前目录

请列出当前目录（C:\\docs）的内容。`,
        check: { tokens: ['dir'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】体会相对路径的便利

想查看 C:\\docs\\private 和 C:\\docs\\game 的内容，可以用绝对路径分别执行 dir C:\\docs\\private 和 dir C:\\docs\\game；但更简便的做法是——当前目录已经在 C:\\docs，直接用相对路径。

当前目录已是 C:\\docs，请输入：<color=red><b>dir private</b></color>`,
        check: { tokens: ['dir', 'private'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】练习：相对路径

请输入：<color=red><b>dir game</b></color>`,
        // 进入本关时先做填空题：根据提示符与相对路径命令，推断 dir 查看目录的绝对路径
        quizOnEnter: {
            input: true,
            title: '想一想 · dir 查看的是哪个目录',
            desc: '某次操作的命令行提示符与已输入的命令如下。请填空：这条 <b class="qz-yellow">dir game</b> 命令查看的目录，它的<b class="qz-green">绝对路径</b>是什么？',
            sample: ['C:\\docs> dir game'],
            errorText: '不对哦——提示符显示当前目录是 C:\\docs，相对路径 game 是从哪里出发的呢？',
            answer: 'C:\\docs\\game'
        },
        check: { tokens: ['dir', 'game'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】复习：绝对路径

请自己写出命令，用绝对路径回到 C:\\hack 目录。

无论当前在哪个目录，绝对路径都能直达目标。`,
        check: { tokens: ['cd', 'C:\\hack'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】复习：绝对路径

请用绝对路径回到 C:\\docs 目录。`,
        check: { tokens: ['cd', 'C:\\docs'], prompt: 'C:\\hack' }
    },
    {
        text: `【目标】复习：相对路径

请自己写出命令，用相对路径进入 private 目录。`,
        check: { tokens: ['cd', 'private'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】练习：查看当前目录

请输入 <color=red><b>dir</b></color> 列出当前目录的内容。`,
        guide: 'quiz', // 隐藏目录树，先答出当前目录才开始任务
        check: { tokens: ['dir'], prompt: 'C:\\docs\\private' }
    },
    {
        text: `【目标】练习：进入下一级

请用相对路径进入 more 目录。`,
        check: { tokens: ['cd', 'more'], prompt: 'C:\\docs\\private' }
    },
    {
        text: `【目标】练习：查看当前目录

请输入 <color=red><b>dir</b></color> 列出当前目录的内容。`,
        guide: 'quiz', // 隐藏目录树，先答出当前目录才开始任务
        check: { tokens: ['dir'], prompt: 'C:\\docs\\private\\more' }
    },
    {
        text: `【目标】回到上一级目录：..

在相对路径里，<color=green><b>..</b></color> 表示<color=green><b>上一级目录</b></color>。

请输入：<color=red><b>cd ..</b></color>，从 more 回到 private`,
        check: { tokens: ['cd', '..'], prompt: 'C:\\docs\\private\\more' }
    },
    {
        text: `【目标】一次上两级：..\\..

两个 .. 用反斜杠连起来写，就是一次上两级。

请输入：<color=red><b>cd ..\\..</b></color>，观察回到了哪里。`,
        guide: 'quiz', // 隐藏目录树，先答出当前目录才开始任务
        check: { tokens: ['cd', '..\\..'], prompt: 'C:\\docs\\private' }
    },
    {
        text: `【目标】复习：从根目录出发

现在回到了最顶层的 C 盘根目录。

请自己写出命令，用相对路径进入 C:\\docs\\private。`,
        // 进入本关时单选测验 cd ..\..（第38关所学）的含义，答对才开始任务
        quizOnEnter: {
            single: true,
            title: '想一想 · cd ..\\.. 是什么意思',
            desc: '第38关执行了 <b class="qz-yellow">cd ..\\..</b>，终端从 C:\\docs\\private 回到了 C:\\。请单选这条命令的含义：',
            errorText: '不对哦，再想一想——第38关执行后，提示符从 C:\\docs\\private 变成了 C:\\。',
            options: [
                { text: '进入上一级目录' },
                { text: '连续两个 ..，一次返回上两级目录', correct: true },
                { text: '进入 C 盘里名字叫 ".." 的目录' },
                { text: '回到终端刚打开时的初始目录' }
            ]
        },
        check: { tokens: ['cd', 'docs\\private'], prompt: 'C:\\' }
    },
    {
        text: `【目标】巧用 .. 组合路径

当前目录是 C:\\docs\\private，要去 C:\\docs\\game：先 .. 回到上一级 docs，再进入 game。两步可以并作一步写。

请输入：<color=red><b>cd ..\\game</b></color>`,
        check: { tokens: ['cd', '..\\game'], prompt: 'C:\\docs\\private' }
    },
    {
        text: `【目标】.. 也可以用在 dir 里

请用相对路径列出上一级目录的内容。`,
        guide: 'quiz', // 隐藏目录树，先答出当前目录才开始任务
        check: { tokens: ['dir', '..'], prompt: 'C:\\docs\\game' }
    },
    {
        text: `【目标】综合练习

请用相对路径回到 C:\\hack 目录。`,
        guide: 'quiz', // 隐藏目录树，先答出当前目录才开始任务
        check: { tokens: ['cd', '..\\..\\hack'], prompt: 'C:\\docs\\game' }
    },
    {
        text: `【目标】综合练习

当前目录是 C:\\hack，请用相对路径回到 C 盘根目录。`,
        check: { tokens: ['cd', '..'], prompt: 'C:\\hack' }
    },
    {
        text: `【目标】综合练习

请列出 C 盘根目录的内容。`,
        check: { tokens: ['dir'], prompt: 'C:\\' }
    },
    {
        text: `【目标】综合练习

请用相对路径进入 C:\\docs 目录。`,
        check: { tokens: ['cd', 'docs'], prompt: 'C:\\' }
    },
    {
        text: `【目标】综合练习

请列出 C:\\docs 目录的内容。`,
        check: { tokens: ['dir'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】综合练习

请用相对路径进入 C:\\docs\\private\\more 目录。`,
        guide: 'quiz', // 隐藏目录树，先答出当前目录才开始任务
        check: { tokens: ['cd', 'private\\more'], prompt: 'C:\\docs' }
    },
    {
        text: `【目标】综合练习

请列出当前目录的内容。`,
        check: { tokens: ['dir'], prompt: 'C:\\docs\\private\\more' }
    },
    {
        text: `【目标】综合练习

当前目录是 C:\\docs\\private\\more，请用相对路径进入 C:\\docs\\game 目录。`,
        check: { tokens: ['cd', '..\\..\\game'], prompt: 'C:\\docs\\private\\more' }
    },
    {
        text: `【目标】综合练习

请列出 C:\\docs\\game 目录的内容。`,
        check: { tokens: ['dir'], prompt: 'C:\\docs\\game' }
    },
    {
        text: `【目标】学习 type 命令：查看文本文件内容

<color=green><b>type</b></color> 用来查看文本文件的内容，后面跟文件的路径。

当前目录已是 C:\\docs\\game，请用相对路径查看 shoplist.txt 的内容：

请输入：<color=red><b>type shoplist.txt</b></color>`,
        check: { tokens: ['type', 'shoplist.txt'], prompt: 'C:\\docs\\game' },
        // 执行判题通过后，先单选 shoplist.txt 的内容，答对才过关
        quizAfter: {
            single: true,
            title: '想一想 · shoplist.txt 的内容',
            desc: '刚才 <b class="qz-yellow">type shoplist.txt</b> 查看了文件内容。请单选：这个文件里写的是什么？',
            errorText: '不对哦，再对照终端里 type shoplist.txt 的输出看看。',
            options: [
                { text: '-Apples\\n-Bananas\\n-Cookies', correct: true },
                { text: '-Milk\\n-Bread\\n-Eggs' },
                { text: 'Apples, Bananas, Cookies' },
                { text: 'I am ok.' }
            ]
        }
    },
    {
        text: `【目标】练习：查看 Python 脚本文件

目录树的 C:\\docs 下有一个 hello.py——这是 Python 脚本文件，.py 文件本质上是文本文件，可以用 type 查看内容。

请自己写出命令，用 hello.py 的<color=green><b>绝对路径</b></color>查看它的内容。`,
        check: { tokens: ['type', 'C:\\docs\\hello.py'] },
        // 执行判题通过后，先单选 hello.py 的内容，答对才过关
        quizAfter: {
            single: true,
            title: '想一想 · hello.py 的内容',
            desc: '刚才用绝对路径查看了 hello.py。请单选：这个脚本文件里写的是什么？',
            errorText: '不对哦，再对照终端里刚才的输出看看。',
            options: [
                { text: 'print("Hello, cmd!")\\nprint("2 + 3 =", 2 + 3)\\nprint("Good study!")', correct: true },
                { text: 'print("hello world")' },
                { text: 'for i in range(10):\\n    print(i)' },
                { text: 'echo "Hello, cmd!"' }
            ]
        }
    },
    {
        text: `【目标】运行 Python 脚本：python 命令

<color=green><b>python</b></color> 命令可以运行 .py 脚本——不再是查看文本，而是真正执行它！格式：python 脚本路径。

不论当前目录是多少，用绝对路径最保险。

请输入：<color=red><b>python C:\\docs\\hello.py</b></color>，运行你的第一个脚本`,
        check: { tokens: ['python', 'C:\\docs\\hello.py'] }
    },
    {
        // 序号54：通关结语
        text: `大功告成！

你已经掌握了命令行最核心的基础：
- 执行命令、使用参数（hi / draw / add / sub）
- 清理屏幕历史（cls）
- 列出目录内容（dir）
- 绝对路径与相对路径
- 切换目录（cd 与 ..）
- 查看文本文件（type）
- 运行 Python 脚本（python）

点击“重新开始”可以再练一遍；也可以切到“自由练习”随便玩。
对了——cool.txt 里还藏着一个秘密……`,
        check: null
    }
];

// Unity 富文本 → HTML
// 先保护已知的富文本标签，再转义其余尖括号（文案中会出现 <DIR>、> 等字符），最后还原标签
// 占位符分隔符用 SOH/STH 控制字符（运行时生成，源码中不含真实控制字节）
function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// <table> 块：竖线 | 分隔单元格，第一行为表头。
// 转成真正的 HTML 表格（格子线由 CSS 绘制），不依赖等宽字体的字符宽度，中文混排也能对齐
function tableToHtml(body) {
    var rows = body.split('\n').filter(function (l) { return l.trim() !== ''; });
    var html = '<div class="table-wrap"><table class="grid-table">';
    rows.forEach(function (r, ri) {
        var cells = r.split('|');
        var tag = ri === 0 ? 'th' : 'td';
        html += '<tr>' + cells.map(function (c) {
            return '<' + tag + '>' + escapeHtml(c.trim()) + '</' + tag + '>';
        }).join('') + '</tr>';
    });
    return html + '</table></div>';
}

function richTextToHtml(s) {
    var SOH = String.fromCharCode(1);
    var STH = String.fromCharCode(2);
    var knownTags = /<\/?(?:color(?:=\w+)?|b|size=\d+)>/g;

    // 先抽出 <table> 块单独转换，其余内容走原有的标签保护流程
    var tables = [];
    s = s.replace(/<table>([\s\S]*?)<\/table>/g, function (m, body) {
        tables.push(tableToHtml(body));
        return STH + (tables.length - 1) + STH;
    });

    var placeholders = [];
    var result = s.replace(knownTags, function (m) {
        placeholders.push(m);
        return SOH + (placeholders.length - 1) + SOH;
    });
    result = result.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    result = result.replace(new RegExp(SOH + '(\\d+)' + SOH, 'g'), function (m, i) {
        return placeholders[+i];
    });
    result = result
        .replace(/<color=(\w+)>/g, '<span class="c-$1">')
        .replace(/<\/color>/g, '</span>')
        .replace(/<size=\d+>/g, '')
        .replace(/<\/size>/g, '');
    return result.replace(new RegExp(STH + '(\\d+)' + STH, 'g'), function (m, i) {
        return tables[+i];
    });
}

// 判题逻辑（对应 DescriptionManager.OnCommandRun）
// promptPath: 执行命令前的工作目录；cmdTokens: 输入命令按空白切分后的数组；showHeader: "显示标题"开关
function checkPass(rule, promptPath, cmdTokens, showHeader) {
    if (!rule) return false;
    if (rule.needHeader && !showHeader) return false;
    if (rule.prompt !== undefined && promptPath !== rule.prompt) return false;
    if (rule.first) return cmdTokens[0] === rule.first;
    if (cmdTokens.length !== rule.tokens.length) return false;
    for (var i = 0; i < rule.tokens.length; i++) {
        if (cmdTokens[i] !== rule.tokens[i]) return false;
    }
    return true;
}

// 跳关秘籍：hi k N（对应 C# OnCommandRun 开头的 hi k 判断，N为要跳到的关卡序号）
function parseJumpCommand(cmdTokens) {
    if (cmdTokens.length === 3 && cmdTokens[0] === 'hi' && cmdTokens[1] === 'k') {
        var n = parseInt(cmdTokens[2], 10);
        if (!isNaN(n) && n > 0) return n;
    }
    return null;
}

// 练习分组：关卡编号不变，把 53 关分为 4 组
const GROUPS = [
    { first: 1, last: 15, name: '命令初探' },
    { first: 16, last: 24, name: 'dir' },
    { first: 25, last: 50, name: 'cd' },
    { first: 51, last: 53, name: 'type' }
];

// 返回关卡所属组的下标（越界返回 -1）
function groupOf(level) {
    for (var i = 0; i < GROUPS.length; i++) {
        if (level >= GROUPS[i].first && level <= GROUPS[i].last) return i;
    }
    return -1;
}

// 教师调试命令：hi d N → 把前 N 关标记为已完成（返回 N），非该格式返回 null
function parseDoneCommand(cmdTokens) {
    if (cmdTokens.length === 3 && cmdTokens[0] === 'hi' && cmdTokens[1] === 'd') {
        var n = parseInt(cmdTokens[2], 10);
        if (!isNaN(n) && n >= 0) return n;
    }
    return null;
}

// 推算每关的"正确当前目录"：从初始 C:\docs 出发，按各关判题规则模拟——
// 只有 cd <路径> 会改变目录，其余命令不影响。返回数组 dirs，dirs[N-1] = 进入第 N 关时应有的目录。
// 解释器类与文件系统由调用方注入（levels.js 不依赖 interpreter.js / fs.js）；
// 浏览器端 filesystem 可省略（fs.js 先于本文件加载，FILESYSTEM 为全局变量）。
function computeExpectedDirs(CmdInterpreter, filesystem) {
    var root = filesystem || (typeof FILESYSTEM !== 'undefined' ? FILESYSTEM : null);
    var sim = new CmdInterpreter(root); // 初始 C:\docs
    var dirs = [sim.currentDir.path];
    for (var i = 1; i < STEPS.length - 1; i++) {
        var rule = STEPS[i] && STEPS[i].check;
        if (rule && rule.tokens && rule.tokens[0] === 'cd' && rule.tokens.length === 2) {
            var target = sim.findDirectory(rule.tokens[1]); // 相对路径基于 sim.currentDir 解析
            if (target) sim.currentDir = target;
        }
        dirs.push(sim.currentDir.path);
    }
    return dirs;
}

if (typeof module !== 'undefined') {
    module.exports = {
        STEPS: STEPS,
        GROUPS: GROUPS,
        groupOf: groupOf,
        richTextToHtml: richTextToHtml,
        checkPass: checkPass,
        parseJumpCommand: parseJumpCommand,
        parseDoneCommand: parseDoneCommand,
        computeExpectedDirs: computeExpectedDirs
    };
}
