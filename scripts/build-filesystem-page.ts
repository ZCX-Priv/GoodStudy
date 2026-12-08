/**
 * filesystem 课件：幻灯片 → 单文件章节长页。
 *
 * 输入：.cache/originals/filesystem.html（原始存档）
 * 输出：resources/01-computer-basics/filesystem/index.html
 *
 * 做什么：
 *   1. 按 <section class="slide"> 边界切出 10 段（含嵌套 section 的括号配对）
 *   2. 每段去掉 eyebrow 英文引导行，h1 → h2.cw-chapter__title，p.lead → p.cw-chapter__desc
 *   3. 其余正文原样搬进 .cw-chapter__body（正文一字不改）
 *   4. 套 docs/02 的页壳：cw-head（面包屑 + 标题 + 导语）+ cw-body
 *   5. 丢掉 topbar / progress-track / navbar / dots（章节导航交宿主侧栏）
 *
 * 用法：bun scripts/build-filesystem-page.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = '.cache/originals/filesystem.html';
const OUT_DIR = 'resources/01-computer-basics/filesystem';
const OUT = path.join(OUT_DIR, 'index.html');

/** 章节表：id / 侧栏名 / 一句话描述（描述取自原 lead，不改写） */
const CHAPTERS = [
  { id: 'course-intro', title: '课程导入：文件在哪里', desc: '电脑中的文件按结构组织，文件系统负责管理，路径负责定位。' },
  { id: 'fs-structure', title: 'Windows 文件系统的基本结构', desc: '目录可以包含子目录与文件，形成层级结构。' },
  { id: 'basic-terms', title: '盘符、根目录、文件夹与文件', desc: '四个基本概念，先弄清再学路径。' },
  { id: 'path-concept', title: '什么是文件路径', desc: '路径是描述位置的一串字符，说明如何从起点找到目标。' },
  { id: 'absolute-path', title: '绝对路径：从固定起点开始', desc: 'Windows 的绝对路径从盘符开始，逐级写出目录。' },
  { id: 'explorer-practice', title: '跟着资源管理器找文件', desc: '点击左侧目录，观察右侧内容变化，找到课程介绍.txt。' },
  { id: 'relative-path', title: '相对路径：从当前位置出发', desc: '不从盘符开始，而是从当前所在目录出发描述目标。' },
  { id: 'dot-symbols', title: '理解 . 和 ..', desc: '点表示当前目录，双点表示上一级目录。' },
  { id: 'relative-demo', title: '当前位置不同，路径含义也不同', desc: '先选位置，再选相对路径，看它最终指向哪里。' },
  { id: 'final-challenge', title: '综合挑战', desc: '根据当前目录判断相对路径最终指向什么位置。' },
];

/**
 * 内联样式清洗表（精确字符串替换，可复现）。
 * 原则：结构性样式换成 class 交给 assets/filesystem.css；纯间距删掉，由
 * `.cw-chapter__body > * + *` 统一给节奏（docs/02 §3）。
 */
const CLEANUPS: Array<{ from: string; to: string }> = [
  { from: 'class="diagram" style="padding:14px;overflow-x:auto"', to: 'class="diagram fs-scroll"' },
  { from: 'class="diagram" style="padding:20px;overflow-x:auto"', to: 'class="diagram fs-scroll"' },
  { from: 'style="min-width:460px;display:block"', to: 'class="fs-svg fs-svg--w460"' },
  { from: 'style="min-width:850px;display:block"', to: 'class="fs-svg fs-svg--w850"' },
  { from: 'style="min-width:700px;display:block"', to: 'class="fs-svg fs-svg--w700"' },
  { from: 'class="explorer-head" style="background:white"', to: 'class="explorer-head"' },
  { from: 'style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"', to: 'class="fs-breadcrumb"' },
  { from: 'style="background:#f8fafc;font-family:Consolas,monospace;font-weight:400"', to: 'class="fs-address"' },
  { from: 'style="font-family:Consolas,monospace"', to: 'class="fs-mono"' },
  { from: 'class="small muted" style="text-align:center;margin-top:15px"', to: 'class="small muted fs-center"' },
  { from: 'style="text-align:center;margin-top:15px"', to: 'class="fs-center"' },
  { from: 'class="diagram" style="margin-top:20px;overflow-x:auto"', to: 'class="diagram fs-scroll"' },
  { from: ' style="margin-top:20px"', to: '' },
  { from: ' style="margin-top:15px"', to: '' },
  { from: ' style="margin-top:12px"', to: '' },
  { from: ' style="margin-top:8px"', to: '' },
  { from: ' style="margin:12px 0"', to: '' },
  { from: ' style="padding:8px 10px"', to: '' },
];

const html = fs.readFileSync(SRC, 'utf8');

/* ---------- 1. 切 slide（按 section 嵌套配对，不能简单非贪婪正则） ---------- */
const start = html.indexOf('<div class="slides"');
const end = html.indexOf('</main>');
if (start < 0 || end < 0) throw new Error('存档结构与预期不符：找不到 slides / main');
const seg = html.slice(start, end);

const parts: string[] = [];
let cursor = 0;
for (;;) {
  const open = seg.indexOf('<section class="slide"', cursor);
  if (open < 0) break;
  let depth = 0;
  let i = open;
  let close = -1;
  while (i < seg.length) {
    const nextOpen = seg.indexOf('<section', i);
    const nextClose = seg.indexOf('</section>', i);
    if (nextClose < 0) break;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + 8;
    } else {
      depth -= 1;
      i = nextClose + 10;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close < 0) throw new Error('第 ' + (parts.length + 1) + ' 段 slide 未闭合');
  parts.push(seg.slice(open, close));
  cursor = close;
}

if (parts.length !== CHAPTERS.length) {
  throw new Error('slide 数（' + parts.length + '）与章节表（' + CHAPTERS.length + '）不一致');
}

/* ---------- 2. 逐段转换 ---------- */
const inlineStyles: string[] = [];

const sections = parts.map((part, index) => {
  const meta = CHAPTERS[index];

  /* 取 slide-inner 内的内容 */
  const innerMatch = part.match(/<div class="slide-inner">([\s\S]*)<\/div>\s*<\/section>\s*$/);
  let inner = innerMatch ? innerMatch[1] : part;
  if (!innerMatch) {
    /* 兜底：直接去掉最外层 section 标签 */
    inner = part.replace(/^<section[^>]*>/, '').replace(/<\/section>\s*$/, '');
  }

  /* 去掉 eyebrow（英文/编号引导行） */
  inner = inner.replace(/<div class="eyebrow"[\s\S]*?<\/div>\s*/i, '');

  /* h1 → chapter title */
  inner = inner.replace(/<h1(\s[^>]*)?>([\s\S]*?)<\/h1>/i, (_m, _attrs, content) => {
    return '<h2 class="cw-chapter__title">' + content.trim() + '</h2>';
  });

  /* p.lead → chapter desc */
  inner = inner.replace(/<p class="lead"[^>]*>([\s\S]*?)<\/p>/i, (_m, content) => {
    return '<p class="cw-chapter__desc">' + content.trim() + '</p>';
  });

  /* 清掉内联样式：能换 class 的换 class，纯间距交给统一节奏 */
  for (const rule of CLEANUPS) inner = inner.split(rule.from).join(rule.to);

  /* 按钮类名对齐设计系统（先长后短） */
  inner = inner.split('class="btn secondary"').join('class="cw-btn"');
  inner = inner.split('class="btn primary"').join('class="cw-btn cw-btn--primary"');
  inner = inner.split('class="btn"').join('class="cw-btn"');

  /* 诊断：收集残留内联样式 */
  const styles = inner.match(/style="[^"]*"/g) || [];
  for (const style of styles) inlineStyles.push(meta.id + ': ' + style);

  const body = inner.trim();

  return [
    '    <section class="cw-chapter" id="' + meta.id + '" data-title="' + meta.title + '" data-desc="' + meta.desc + '">',
    '      <span class="cw-chapter__index">第 ' + (index + 1) + ' 章 / 共 ' + CHAPTERS.length + ' 章</span>',
    body,
    '    </section>',
  ].join('\n');
});

/* ---------- 3. 组装页面 ---------- */
const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Windows 文件系统 · 计算机基础</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/filesystem.css">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">Windows 文件系统</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">共 ${CHAPTERS.length} 章</li>
    </ol>
    <h1 class="cw-title">Windows 文件系统与路径</h1>
    <p class="cw-lead">文件都存在哪里、怎么描述它的位置，以及绝对路径与相对路径的区别。</p>
  </header>

  <main class="cw-body">

${sections.join('\n\n')}

  </main>

</div>
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/filesystem.js"></script>
</body>
</html>
`;

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, page, 'utf8');

console.log('生成 ' + OUT + '（' + Buffer.byteLength(page, 'utf8') + ' 字节，' + CHAPTERS.length + ' 章）');
if (inlineStyles.length === 0) {
  console.log('内联 style 已清零');
} else {
  console.log('残留内联 style ' + inlineStyles.length + ' 处（需处理）：');
  for (const item of inlineStyles) console.log('  ' + item);
}
