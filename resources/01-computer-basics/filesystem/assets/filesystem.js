/*
 * Windows 文件系统 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/filesystem 的原内联脚本（存档 .cache/originals/filesystem.html）。
 *
 * 相对原版只改了三件事：
 *   1. 删掉幻灯片引擎（goToSlide / changeSlide / dots / prev / next / 左右方向键）——
 *      拆页后章节导航交给宿主侧栏，页内不需要翻页状态机。
 *   2. 生成的按钮改用设计系统类名 .cw-btn（不再写内联样式、不再用 #94a3b8 硬编码色）。
 *   3. escapeHtml 的 String.replaceAll（Chrome 85+）改为全局正则 replace，兼容 Chrome 80。
 *
 * 其余逻辑（资源管理器模拟、相对路径解析、判题）与原版逐行一致，未做改写。
 */


/* ---------- 模拟资源管理器：数据结构 ---------- */
const explorerFS = {
  name: "此电脑",
  type: "root",
  folders: [
    {
      name: "C:",
      type: "drive",
      folders: [
        {
          name: "Users",
          folders: [
            {
              name: "Li",
              folders: [
                {
                  name: "Desktop",
                  folders: [],
                  files: [
                    "浏览器快捷方式.lnk",
                    "课程安排.txt"
                  ]
                },
                {
                  name: "Documents",
                  folders: [
                    {
                      name: "课程",
                      folders: [
                        {
                          name: "计算机基础",
                          folders: [],
                          files: [
                            "第一课.pptx",
                            "第二课.pptx",
                            "第三课.pptx"
                          ]
                        },
                        {
                          name: "英语",
                          folders: [],
                          files: [
                            "单词表.docx",
                            "阅读材料.pdf"
                          ]
                        }
                      ],
                      files: [
                        "课程介绍.txt",
                        "课程计划.docx"
                      ]
                    },
                    {
                      name: "个人资料",
                      folders: [],
                      files: [
                        "个人简历.docx"
                      ]
                    }
                  ],
                  files: [
                    "个人笔记.txt"
                  ]
                },
                {
                  name: "Downloads",
                  folders: [
                    {
                      name: "软件安装包",
                      folders: [],
                      files: [
                        "setup.exe"
                      ]
                    }
                  ],
                  files: [
                    "下载说明.txt"
                  ]
                },
                {
                  name: "Pictures",
                  folders: [
                    {
                      name: "旅行",
                      folders: [],
                      files: [
                        "照片1.jpg",
                        "照片2.jpg"
                      ]
                    }
                  ],
                  files: [
                    "壁纸.jpg"
                  ]
                }
              ],
              files: [
                "用户说明.txt"
              ]
            },
            {
              name: "Public",
              folders: [
                {
                  name: "Documents",
                  folders: [],
                  files: [
                    "公共文档.txt"
                  ]
                },
                {
                  name: "Pictures",
                  folders: [],
                  files: [
                    "公共图片.jpg"
                  ]
                }
              ],
              files: []
            }
          ],
          files: []
        },
        {
          name: "Windows",
          folders: [
            {
              name: "System32",
              folders: [],
              files: [
                "kernel32.dll",
                "notepad.exe"
              ]
            },
            {
              name: "Fonts",
              folders: [],
              files: [
                "字体文件示例.ttf"
              ]
            }
          ],
          files: [
            "explorer.exe"
          ]
        },
        {
          name: "Program Files",
          folders: [
            {
              name: "Common Files",
              folders: [],
              files: [
                "共享组件示例.dll"
              ]
            },
            {
              name: "ExampleApp",
              folders: [],
              files: [
                "ExampleApp.exe"
              ]
            }
          ],
          files: []
        }
      ],
      files: []
    },
    {
      name: "D:",
      type: "drive",
      folders: [
        {
          name: "课程资料",
          folders: [
            {
              name: "计算机基础",
              folders: [],
              files: [
                "第一课.pptx",
                "第二课.pptx"
              ]
            },
            {
              name: "易经入门",
              folders: [],
              files: [
                "第一章.docx"
              ]
            }
          ],
          files: [
            "课程安排.xlsx"
          ]
        },
        {
          name: "工作",
          folders: [],
          files: [
            "工作计划.docx"
          ]
        }
      ],
      files: [
        "说明.txt"
      ]
    },
    {
      name: "E:",
      type: "drive",
      folders: [
        {
          name: "备份",
          folders: [],
          files: [
            "备份说明.txt"
          ]
        }
      ],
      files: []
    }
  ],
  files: []
};

/* ---------- 当前目录路径 ---------- */
var explorerCurrentPath = ['C:'];

/* 获取当前目录节点 */
function getExplorerNode(pathParts) {
  var node = explorerFS;
  for (var i = 0; i < pathParts.length; i++) {
    var part = pathParts[i];
    node = node.folders.find(function (x) {
      return x.name === part;
    });
    if (!node) return null;
  }
  return node;
}

/* 获取当前目录完整路径 */
function getExplorerPath(pathParts) {
  if (pathParts.length === 0) return '此电脑';
  if (pathParts.length === 1) return pathParts[0] + '\\';
  return pathParts[0] + '\\' + pathParts.slice(1).join('\\');
}

/* 进入指定目录 */
function explorerEnter(name) {
  explorerCurrentPath.push(name);
  renderExplorer();
}

/* 返回上一级 */
function explorerUp() {
  if (explorerCurrentPath.length > 0) explorerCurrentPath.pop();
  renderExplorer();
}

/* 跳转到指定层级 */
function explorerJump(index) {
  explorerCurrentPath = explorerCurrentPath.slice(0, index + 1);
  renderExplorer();
}

/* 点击文件：算出绝对路径 */
function explorerOpenFile(fileName) {
  var fullPath = getExplorerPath(explorerCurrentPath) + '\\' + fileName;
  var fb = document.getElementById('absoluteFeedback');
  if (!fb) return;
  fb.className = 'feedback ok';
  fb.innerHTML =
    '已找到目标文件：<br>' +
    '<strong>' + escapeHtml(fileName) + '</strong><br>' +
    '文件的绝对路径是：<br>' +
    "<strong class='big-code'>" + escapeHtml(fullPath) + '</strong>';
}

/* 绘制资源管理器 */
function renderExplorer() {
  var node = getExplorerNode(explorerCurrentPath);
  var side = document.getElementById('explorerSide');
  var main = document.getElementById('explorerMain');
  var address = document.getElementById('explorerAddress');
  var breadcrumb = document.getElementById('explorerBreadcrumb');
  if (!node || !side || !main || !address || !breadcrumb) return;

  var fullPath = getExplorerPath(explorerCurrentPath);
  address.textContent = fullPath;

  side.innerHTML = '';
  main.innerHTML = '';
  breadcrumb.innerHTML = '';

  /* 面包屑导航 */
  var allParts = ['此电脑'].concat(explorerCurrentPath);
  allParts.forEach(function (part, index) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'cw-btn cw-btn--sm';
    button.textContent = part;
    button.onclick = function () {
      if (index === 0) explorerCurrentPath = [];
      else explorerJump(index - 1);
    };
    breadcrumb.appendChild(button);

    if (index < allParts.length - 1) {
      var sep = document.createElement('span');
      sep.className = 'fs-sep';
      sep.textContent = '>';
      breadcrumb.appendChild(sep);
    }
  });

  /* 左侧目录导航：此电脑 */
  var rootButton = document.createElement('button');
  rootButton.type = 'button';
  rootButton.className = 'explorer-item' + (explorerCurrentPath.length === 0 ? ' active' : '');
  rootButton.textContent = '此电脑';
  rootButton.onclick = function () {
    explorerCurrentPath = [];
    renderExplorer();
  };
  side.appendChild(rootButton);

  var folders = node.folders || [];

  /* 左侧目录导航：当前目录的子目录 */
  folders.forEach(function (folder) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'explorer-item';
    button.textContent = folder.name;
    button.onclick = function () {
      explorerEnter(folder.name);
    };
    side.appendChild(button);
  });

  /* 右侧内容区：子目录 */
  folders.forEach(function (folder) {
    var item = document.createElement('div');
    item.className = 'explorer-file';
    var symbol = document.createElement('div');
    symbol.className = 'file-symbol';
    var name = document.createElement('span');
    name.textContent = folder.name;
    item.appendChild(symbol);
    item.appendChild(name);
    item.onclick = function () {
      explorerEnter(folder.name);
    };
    main.appendChild(item);
  });

  /* 右侧内容区：文件 */
  var files = node.files || [];
  files.forEach(function (fileName) {
    var item = document.createElement('div');
    item.className = 'explorer-file';
    var symbol = document.createElement('div');
    symbol.className = 'file-symbol doc';
    var name = document.createElement('span');
    name.textContent = fileName;
    item.appendChild(symbol);
    item.appendChild(name);
    item.onclick = function () {
      explorerOpenFile(fileName);
    };
    main.appendChild(item);
  });

  /* 空目录提示 */
  if (folders.length === 0 && files.length === 0) {
    var empty = document.createElement('p');
    empty.className = 'muted small';
    empty.textContent = '此文件夹为空。';
    main.appendChild(empty);
  }
}

/* 自动定位课程介绍.txt（第 6 章的“看答案”入口） */
function explorerGoToTarget() {
  explorerCurrentPath = ['C:', 'Users', 'Li', 'Documents', '课程'];
  renderExplorer();
  explorerOpenFile('课程介绍.txt');
}

/* 第 6 章：直接给出绝对路径答案 */
function showAbsoluteAnswer() {
  var fb = document.getElementById('absoluteFeedback');
  if (!fb) return;
  fb.className = 'feedback ok';
  fb.innerHTML =
    '目标文件的绝对路径是：<br><strong class="big-code">C:\\Users\\Li\\Documents\\课程\\课程介绍.txt</strong><br>' +
    '它从 C: 盘开始，经过 Users、Li、Documents、课程，最后找到课程介绍.txt。';
}

/* 初始化资源管理器 */
renderExplorer();

/* ---------- 第 9 章：相对路径解析 ---------- */
var currentDir = 'D:\\课程';

var treeNodes = document.querySelectorAll('.tree-node');
for (var t = 0; t < treeNodes.length; t++) {
  (function (node) {
    node.onclick = function () {
      var all = document.querySelectorAll('.tree-node');
      for (var k = 0; k < all.length; k++) all[k].classList.remove('selected');
      node.classList.add('selected');
      currentDir = node.getAttribute('data-current');
      var cp = document.getElementById('currentPath');
      if (cp) cp.textContent = currentDir;
      var fb = document.getElementById('relativeFeedback');
      if (fb) {
        fb.className = 'feedback';
        fb.textContent = '';
      }
    };
  })(treeNodes[t]);
}

function resolveRelative() {
  var select = document.getElementById('relativeSelect');
  var fb = document.getElementById('relativeFeedback');
  if (!select || !fb) return;
  var rel = select.value;
  var parts = currentDir.split('\\').filter(Boolean);
  var relParts = rel.split('\\').filter(Boolean);
  for (var i = 0; i < relParts.length; i++) {
    var p = relParts[i];
    if (p === '.') continue;
    if (p === '..') {
      if (parts.length) parts.pop();
    } else {
      parts.push(p);
    }
  }
  var result = parts.join('\\');
  if (!/\\.(txt|png|docx)$/i.test(result)) result += '\\';
  fb.className = 'feedback ok';
  fb.innerHTML =
    '解析结果：<br><strong class="big-code">' + escapeHtml(result) + '</strong><br>' +
    '解析过程：从当前目录出发，逐段处理相对路径中的目录名称、. 和 ..。';
}

/* Chrome 80 没有 String.prototype.replaceAll */
function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ---------- 第 10 章：综合练习 ---------- */
function checkQuiz() {
  var selected = document.querySelector('input[name="quiz"]:checked');
  var fb = document.getElementById('quizFeedback');
  if (!fb) return;
  if (!selected) {
    fb.className = 'feedback no';
    fb.textContent = '请先选择一个答案。';
    return;
  }
  if (selected.value === 'b') {
    fb.className = 'feedback ok';
    fb.innerHTML =
      '回答正确！<br><br>当前目录是：<span class="code">C:\\Users\\Li\\Documents\\课程</span><br>' +
      '路径以 <span class="code">..</span> 开头，先返回上一级目录：<span class="code">C:\\Users\\Li\\Documents</span><br>' +
      '再进入“图片”目录，找到封面.png。<br><br>最终路径：<br>' +
      '<strong class="big-code">C:\\Users\\Li\\Documents\\图片\\封面.png</strong>';
  } else {
    fb.className = 'feedback no';
    fb.innerHTML =
      '还差一点。请记住：<br><span class="code">..</span> 表示返回上一级目录，而不是进入当前目录中的子目录。再试一次。';
  }
}
