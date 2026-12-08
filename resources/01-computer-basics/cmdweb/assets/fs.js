// 虚拟文件系统数据
// 从 Unity 项目 Interpreter.cs 的 strWindowsfileSystem XML 原样移植
// 结构：{ type: 'dir'|'file', name, path, date, time, size?, content?, children? }

const FILESYSTEM = {
    type: 'dir',
    name: 'C:',
    path: 'C:\\',
    date: '2026/10/08',
    time: '09:08',
    children: [
        {
            type: 'dir',
            name: 'docs',
            path: 'C:\\docs',
            date: '2026/10/08',
            time: '09:08',
            children: [
                {
                    type: 'dir',
                    name: 'private',
                    path: 'C:\\docs\\private',
                    date: '2026/10/08',
                    time: '09:18',
                    children: [
                        {
                            type: 'dir',
                            name: 'more',
                            path: 'C:\\docs\\private\\more',
                            date: '2026/10/08',
                            time: '09:18',
                            children: [
                                {
                                    type: 'file',
                                    name: 'secret.txt',
                                    path: 'C:\\docs\\private\\more\\',
                                    date: '2026/10/08',
                                    time: '09:29',
                                    size: 64,
                                    content: 'PxNmGkl6M+jDP4AYAKZET18SEnWD5qw5LIP9174lONWslF144K9VHFIk1JA='
                                }
                            ]
                        }
                    ]
                },
                {
                    type: 'dir',
                    name: 'game',
                    path: 'C:\\docs\\game',
                    date: '2026/10/08',
                    time: '09:22',
                    children: [
                        {
                            type: 'file',
                            name: 'shoplist.txt',
                            path: 'C:\\docs\\',
                            date: '2026/10/08',
                            time: '09:19',
                            size: 125,
                            content: '-Apples\\n-Bananas\\n-Cookies'
                        }
                    ]
                },
                {
                    type: 'file',
                    name: 'ok.txt',
                    path: 'C:\\docs\\',
                    date: '2026/10/08',
                    time: '09:20',
                    size: 8,
                    content: 'I am ok.'
                },
                {
                    type: 'file',
                    name: 'moretodo.txt',
                    path: 'C:\\docs\\',
                    date: '2026/10/08',
                    time: '09:21',
                    size: 8,
                    content: 'A, B, C.'
                },
                {
                    type: 'file',
                    name: 'hello.py',
                    path: 'C:\\docs\\',
                    date: '2026/10/08',
                    time: '09:23',
                    size: 67,
                    content: 'print("Hello, cmd!")\\nprint("2 + 3 =", 2 + 3)\\nprint("Good study!")'
                }
            ]
        },
        {
            type: 'dir',
            name: 'hack',
            path: 'C:\\hack',
            date: '2026/10/09',
            time: '09:09',
            children: [
                {
                    type: 'file',
                    name: 'moretodo.txt',
                    path: 'C:\\hack\\',
                    date: '2026/10/09',
                    time: '09:39',
                    size: 30,
                    content: "Don't forget this other stuff."
                },
                {
                    type: 'dir',
                    name: 'docs',
                    path: 'C:\\hack\\docs',
                    date: '2026/10/10',
                    time: '09:10',
                    children: []
                }
            ]
        },
        {
            type: 'file',
            name: 'cool.txt',
            path: 'C:\\',
            date: '2026/10/11',
            time: '09:11',
            size: 820,
            content: "There is a hidden command in this terminal called 'secret'."
        }
    ]
};

// 为每个节点补充 parent 指针，供 ".." 相对路径解析使用
(function linkParents(node, parent) {
    node.parent = parent || null;
    (node.children || []).forEach(function (child) {
        linkParents(child, node);
    });
})(FILESYSTEM, null);

if (typeof module !== 'undefined') module.exports = { FILESYSTEM: FILESYSTEM };
