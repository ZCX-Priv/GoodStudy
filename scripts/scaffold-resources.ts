import fs from 'node:fs';
import path from 'node:path';

const RESOURCES = path.resolve('resources');
const ORIGIN = 'https://cmd.goodstudy.fun/';

interface ItemDef {
  slug: string;
  name: string;
  description: string;
  icon: string;
}

interface CatDef {
  slug: string;
  name: string;
  description: string;
  icon: string;
  order: number;
  items: ItemDef[];
}

const CATS: CatDef[] = [
  {
    slug: '01-computer-basics',
    name: '计算机基础',
    description: '从发展史到命令行，建立对一台电脑的整体认知',
    icon: 'Monitor',
    order: 1,
    items: [
      { slug: 'computerhistory', name: '计算机发展史', description: '四代技术演进与三条分类主线', icon: 'History' },
      { slug: 'computer_components', name: '计算机组成部件', description: '教材模型到现代整机的三层认知', icon: 'Boxes' },
      { slug: 'hardware', name: '计算机硬件', description: '三维拆解，看清每个部件的作用', icon: 'Cpu' },
      { slug: 'computer_components_sorting', name: '组成部件重建练习', description: '拖拽重建整机结构', icon: 'Gamepad2' },
      { slug: 'keyboard', name: '打字小达人', description: '键盘闯关，从字母到汉字', icon: 'Keyboard' },
      { slug: 'gui', name: '窗口', description: '图形界面与对话框交互探索', icon: 'Presentation' },
      { slug: 'filesystem', name: 'Windows 文件系统', description: '盘符、目录与绝对相对路径', icon: 'FolderTree' },
      { slug: 'cmdweb', name: '命令行模拟练习', description: '虚拟 Windows 命令行与目录树', icon: 'Terminal' },
      { slug: 'numberbase', name: '数制', description: '二进制、十进制、十六进制互转', icon: 'Type' },
      { slug: 'ascii', name: 'ASCII 字符集', description: '字符与编码的双向转换', icon: 'Hash' },
      { slug: 'bytecode', name: 'HexView 文件查看器', description: '本地查看任意文件的十六进制', icon: 'FileSearch' },
      { slug: 'mdeditor', name: 'Markdown 编辑器', description: '离线 Markdown 实时预览', icon: 'FileText' },
    ],
  },
  {
    slug: '02-tech-power',
    name: '科技强国',
    description: '从国防现代化到关键核心技术自主',
    icon: 'Rocket',
    order: 2,
    items: [
      { slug: 'kjqgm', name: '科技强国', description: '国防现代化与核心技术攻关', icon: 'Rocket' },
      { slug: 'chip', name: '芯片产业链', description: '设计、制造、封测到终端应用', icon: 'Layers' },
    ],
  },
  {
    slug: '03-cryptography',
    name: '密码学基础',
    description: '从古典密写到国密算法与区块链',
    icon: 'Lock',
    order: 3,
    items: [
      { slug: 'crypto', name: '密码学基础', description: '古典密写到现代密码体制', icon: 'Lock' },
      { slug: 'cryptoprac', name: '加解密实训指导', description: 'CyberChef 逐步操作指引', icon: 'Wrench' },
      { slug: 'sm2keygen', name: 'SM2 密钥对生成器', description: '国密 sm2p256v1 密钥对生成', icon: 'Key' },
      { slug: 'CyberChef', name: 'CyberChef', description: '离线加解密与编码工具箱', icon: 'FlaskConical' },
      { slug: 'hashintro', name: '哈希基础', description: 'MD5、SHA 与 SM3 的指纹原理', icon: 'Hash' },
      { slug: 'blockchain', name: '区块链', description: '哈希链与工作量证明模拟', icon: 'Link' },
    ],
  },
  {
    slug: '04-assembly',
    name: '汇编语言',
    description: '从 8086 实模式到 x64，看清内存与调用约定',
    icon: 'Microchip',
    order: 4,
    items: [
      { slug: 'memlayoutdrag', name: '内存显示布局一', description: '拖拽理解内存分段布局', icon: 'Layers' },
      { slug: 'memlayout', name: '内存显示布局二', description: '分段的另一种呈现方式', icon: 'Blocks' },
      { slug: '8086-basics', name: '8086 基础', description: '实模式寄存器与寻址方式', icon: 'Cpu' },
      { slug: '8086-to-x86', name: 'x86 基础', description: '32 位寄存器与保护模式', icon: 'Code' },
      { slug: '8086-to-x64', name: 'x64 基础', description: '64 位扩展与新增寄存器', icon: 'Microchip' },
      { slug: '8086game', name: '8086 寓教于乐', description: '用游戏理解指令执行', icon: 'Gamepad2' },
      { slug: '8086functioncall', name: '8086 函数调用', description: '栈帧与参数传递过程', icon: 'Workflow' },
      { slug: 'x32functioncall', name: 'x86 函数调用', description: '调用约定的差异对比', icon: 'GitMerge' },
      { slug: 'memory', name: '内存操作', description: '寻址与读写指令演练', icon: 'MemoryStick' },
    ],
  },
  {
    slug: '05-malware',
    name: '恶意代码分析',
    description: 'PE 结构、动态调试与内存对抗',
    icon: 'ShieldAlert',
    order: 5,
    items: [
      { slug: 'PEformat', name: 'PE 格式', description: 'PE 文件结构与字段布局', icon: 'FileCode' },
      { slug: 'PE-analyzer', name: 'PE 文件查看器', description: '本地解析 PE 头与节表', icon: 'FileSearch' },
      { slug: 'timestamp', name: '时间戳转换器', description: 'Unix 时间戳与可读时间互转', icon: 'Clock' },
      { slug: 'ce-intro', name: 'CheatEngine 入门', description: 'CE 内存扫描基础', icon: 'Crosshair' },
      { slug: 'cepractice', name: 'CE 内存搜索与修改实训', description: '数值搜索与改写的完整流程', icon: 'Target' },
      { slug: 'dynamicallocation', name: '动态内存分配', description: '堆区分配与指针', icon: 'Box' },
      { slug: 'dll-explained', name: 'dll 与 exe', description: '模块导出与加载机制', icon: 'Package' },
      { slug: 'dynamicbasic', name: '动态基础技术实训', description: '调试器与断点基础', icon: 'Bug' },
      { slug: 'dynamicadvanced', name: '动态高级技术实训', description: '反调试与内存断点', icon: 'Zap' },
      { slug: 'staticadvanced', name: '静态高级技术实训', description: '反编译与静态分析进阶', icon: 'Search' },
    ],
  },
  {
    slug: '06-cybersec',
    name: '网络安全',
    description: '协议栈、常见漏洞与攻防演练',
    icon: 'Network',
    order: 6,
    items: [
      { slug: 'cyberSecurityIntro', name: '网络安全概述', description: '威胁模型与防护体系', icon: 'Shield' },
      { slug: 'tcpip', name: '网络协议栈', description: '分层封装与传输过程', icon: 'Network' },
      { slug: 'price', name: '业务逻辑篡改', description: '价格参数篡改与防护', icon: 'Activity' },
      { slug: 'sqli', name: 'SQL 注入', description: '注入原理与常见绕过', icon: 'Database' },
      { slug: 'xss', name: 'XSS', description: '跨站脚本的注入点与利用', icon: 'Code' },
      { slug: 'path-traversal', name: '目录遍历', description: '路径穿越与目录限制', icon: 'Folder' },
      { slug: 'wifi', name: 'WiFi 安全', description: '无线网络与抓包基础', icon: 'Wifi' },
      { slug: 'honeypot', name: '蜜罐', description: '诱捕、记录与分析', icon: 'Siren' },
      { slug: 'Jailbreak', name: '提示词注入', description: '大模型提示词的越权尝试', icon: 'MessageSquare' },
      { slug: 'msf', name: '渗透原理', description: '侦察、利用与提权流程', icon: 'Crosshair' },
      { slug: 'cyberconcept', name: '网络攻防概念详解', description: '术语与攻防模型', icon: 'BookOpen' },
      { slug: 'cyber', name: '攻防演练', description: '红蓝对抗综合场景', icon: 'Swords' },
      { slug: 'apt', name: 'APT', description: '高级持续性威胁的攻击链', icon: 'Ghost' },
      { slug: 'cyberResponse', name: '攻防策略演练', description: '应急响应与处置', icon: 'Radar' },
      { slug: 'ics-intro', name: '工控安全', description: '工业控制系统与协议风险', icon: 'Factory' },
      { slug: 'ics', name: '工控模拟', description: '工控环境仿真操作', icon: 'Server' },
    ],
  },
  {
    slug: '07-data-analysis',
    name: '数据分析',
    description: '结构化数据、关联合并与函数实战',
    icon: 'Table',
    order: 7,
    items: [
      { slug: 'structuredataintro', name: '结构化数据介绍', description: '表结构与字段类型', icon: 'Table' },
      { slug: 'datajoin', name: '关联合并介绍', description: '多表关联的逻辑', icon: 'GitMerge' },
      { slug: 'datajoinprac', name: '关联合并演示', description: '逐步演示关联过程', icon: 'Play' },
      { slug: 'dataanalysis', name: '案例练习', description: '完整的数据分析流程', icon: 'List' },
      { slug: 'vlookup', name: 'VLOOKUP 函数用法', description: '查找匹配的典型用法', icon: 'Search' },
    ],
  },
];

function writeJson(file: string, data: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

let catCount = 0;
let itemCount = 0;

for (const cat of CATS) {
  const catDir = path.join(RESOURCES, cat.slug);
  writeJson(path.join(catDir, 'category.json'), {
    name: cat.name,
    description: cat.description,
    icon: cat.icon,
    order: cat.order,
  });
  catCount += 1;

  cat.items.forEach((item, index) => {
    const itemDir = path.join(catDir, item.slug);
    fs.mkdirSync(itemDir, { recursive: true });
    writeJson(path.join(itemDir, 'item.json'), {
      name: item.name,
      description: item.description,
      icon: item.icon,
      order: index + 1,
      url: ORIGIN + item.slug + '/',
    });
    itemCount += 1;
  });
}

const readme = [
  '# resources 目录说明',
  '',
  '这里是插件式资源库。新增内容不需要改任何代码，保存后页面会自动刷新。',
  '',
  '## 目录结构',
  '',
  '```',
  'resources/',
  '  01-computer-basics/         ← 分类文件夹（名字随意，建议带序号）',
  '    category.json             ← 必须有：分类元数据',
  '    computerhistory/          ← 项目文件夹（名字即 slug，参与 URL）',
  '      item.json               ← 必须有：项目元数据',
  '      index.html              ← 可选：本地课件入口',
  '```',
  '',
  '## category.json',
  '',
  '```json',
  '{ "name": "计算机基础", "description": "一句话简介", "icon": "Monitor", "order": 1 }',
  '```',
  '',
  '## item.json',
  '',
  '```json',
  '{ "name": "计算机发展史", "description": "一句话简介", "icon": "History", "order": 1 }',
  '```',
  '',
  '承载内容有两种方式，二选一：',
  '',
  '1. **本地文件**：在同级放 `index.html`（及其 css/js/图片），会自动以 `/resources/<分类>/<项目>/index.html` 加载。',
  '2. **远程地址**：在 item.json 里写 `"url": "https://..."`，优先级高于本地 index.html。',
  '',
  '## 图标',
  '',
  '`icon` 填 Lucide 图标名（PascalCase，如 `Monitor`、`FileCode`）。',
  '完整列表见 https://lucide.dev/icons 。名字写错不会报错，会退化成占位图标。',
  '',
  '## 在课件里使用宿主的图标',
  '',
  '本地课件与宿主同源，可以直接借用宿主的 Lucide：',
  '',
  '```html',
  '<i data-lucide="Cpu"></i>',
  '<script>',
  '  parent.HostIcons.render();',
  '</script>',
  '```',
  '',
  '## 排序',
  '',
  '优先用 `order` 数字升序；没写 order 的按文件夹名字典序排在后面。',
  '',
].join('\n');

fs.writeFileSync(path.join(RESOURCES, 'README.md'), readme, 'utf8');

console.log('categories:', catCount, 'items:', itemCount);
