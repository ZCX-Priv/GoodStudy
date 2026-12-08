/**
 * 把 .cache/inspect/computer_components.plain.html（已抽掉图片的官网副本）
 * 按 lesson 拆成 11 个 kit 风格页面 + 支线页 + 术语页，并生成 item.json。
 *
 * 原则：正文 HTML 一字不改，只做「去页壳 / 去英文引导行 / 换链接与图片路径 / 套统一模板」。
 * 用法：bun scripts/build-components-pages.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = '.cache/inspect/computer_components.plain.html';
const ROOT = 'resources/01-computer-basics/computer_components';
const PAGES = path.join(ROOT, 'pages');
const SLUG = 'computer_components';

const plain = fs.readFileSync(SRC, 'utf8');
fs.mkdirSync(PAGES, { recursive: true });

/* ---------- 1. 切出每个 lesson ---------- */
const marks = [...plain.matchAll(/<section class="lesson[^"]*"[^>]*>/g)];
const lessons = marks.map((m, i) => {
  const start = m.index!;
  const end = i + 1 < marks.length ? marks[i + 1].index! : plain.indexOf('</main>', start);
  const title = (m[0].match(/data-title="([^"]*)"/) || [])[1] || '第 ' + (i + 1) + ' 节';
  return { title, html: plain.slice(start, end) };
});

/* ---------- 2. 支线与术语数据（从原脚本里取，保证文字一致） ---------- */
const script = [...plain.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');

function sliceBalanced(text: string, startMark: string): string {
  const i = text.indexOf(startMark);
  if (i < 0) return '';
  let j = i + startMark.length;
  let depth = 0;
  let quote = '';
  let inTemplate = false;
  for (; j < text.length; j += 1) {
    const ch = text[j];
    if (quote) {
      if (ch === '\\') { j += 1; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') { j += 1; continue; }
      if (ch === '`') inTemplate = false;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '`') { inTemplate = true; continue; }
    if (ch === '{' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ']') {
      depth -= 1;
      if (depth === 0) return text.slice(i + startMark.length - 1, j + 1);
    }
  }
  return '';
}

const branches = new Function('return ' + sliceBalanced(script, 'branches = '))() as Record<string, { title: string; body: string }>;
const glossary = new Function('return ' + sliceBalanced(script, 'glossary = '))() as Array<[string, string]>;

/* ---------- 3. 页面模板 ---------- */
const SHORT: Array<[string, string]> = [
  ['00-overview', '三层认知地图'],
  ['01-textbook-system', '传统教材的计算机系统'],
  ['02-four-parts', '四大部件与冯·诺依曼'],
  ['03-memory-system', '存储体系'],
  ['04-sram-dram-nand', 'SRAM / DRAM / NAND'],
  ['05-modern-pc', '现代 PC 实际结构'],
  ['06-gpu', 'GPU 与显卡'],
  ['07-dram-family', 'DDR 家族'],
  ['08-smartphone', '手机 SoC'],
  ['09-synthesis', '一张图串起来'],
  ['10-selfcheck', '知识自测'],
];

function normInner(raw: string, chapter: number): { title: string; lead: string; body: string } {
  let html = raw;

  /* 去掉 <section> 外壳与页壳残留 */
  html = html.replace(/^<section class="lesson[^"]*"[^>]*>/, '');
  html = html.replace(/<\/section>\s*$/, '');
  html = html.replace(/<div class="lesson-footer">[\s\S]*?<\/div>/g, '');
  html = html.replace(/<div class="eyebrow">[\s\S]*?<\/div>\s*/g, '');

  /* 标题与导语交给页壳 */
  const h2 = html.match(/<h2>([\s\S]*?)<\/h2>/);
  const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/);
  const title = h2 ? h2[1].trim() : '';
  const leadText = lead ? lead[1].trim() : '';
  html = html.replace(/<h2>[\s\S]*?<\/h2>\s*/, '');
  html = html.replace(/<p class="lead">[\s\S]*?<\/p>\s*/, '');

  /* 支线按钮 → 支线页锚点 */
  html = html.replace(
    /<button class="branch-link" data-branch="([^"]+)">([\s\S]*?)<\/button>/g,
    (_m, id, inner) => '<a class="branch-link" href="branches.html#' + id + '">' + inner + '</a>'
  );

  /* 图片：data-zoom → kit 灯箱；占位符 → 真实文件 */
  html = html.replace(/<img([^>]*?)data-zoom="1"[^>]*?>/g, (m) => {
    const cleaned = m
      .replace(/\sdata-zoom="1"/, '')
      .replace(/\sdata-zoom-title="[^"]*"/, '');
    return cleaned.replace('<img', '<img data-kit-lightbox');
  });
  html = html.replace(/@@IMG(\d+)@@/g, (_m, n) => '../assets/img/' + SLUG + '-' + String(n).padStart(2, '0') + '.jpg');

  /* 内联 font-size 会破坏字号阶梯，去掉；颜色变量由 components.css 的别名接住 */
  html = html.replace(/\sstyle="font-size:\d+px"/g, '');
  html = html
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : line.replace(/^\s{6}/, '    ')))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  void chapter;
  return { title, lead: leadText, body: html };
}

function pageShell(opts: {
  chapter: number;
  total: number;
  title: string;
  lead: string;
  body: string;
  prev: { file: string; name: string } | null;
  next: { file: string; name: string } | null;
}): string {
  const crumb = '<li class="cw-crumbs__item cw-crumbs__item--current">第 ' + opts.chapter + ' 章</li>';
  const prevHtml = opts.prev
    ? '<a class="cw-pager cw-pager--prev" href="' + opts.prev.file + '">\n      <span class="cw-pager__dir">上一章</span>\n      <span class="cw-pager__name">' + opts.prev.name + '</span>\n    </a>'
    : '<span class="cw-pager__spacer" aria-hidden="true"></span>';
  const nextHtml = opts.next
    ? '<a class="cw-pager cw-pager--next" href="' + opts.next.file + '">\n      <span class="cw-pager__dir">下一章</span>\n      <span class="cw-pager__name">' + opts.next.name + '</span>\n    </a>'
    : '<span class="cw-pager__spacer" aria-hidden="true"></span>';

  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${opts.title} · 计算机组成部件</title>
<link rel="stylesheet" href="../../../_shared/courseware-kit.css">
<link rel="stylesheet" href="../assets/components.css">
<script src="../../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">计算机组成部件</li>
      ${crumb}
    </ol>
    <h1 class="cw-title">${opts.title}</h1>
    <p class="cw-lead">${opts.lead}</p>
  </header>

  <main class="cw-body">

    <div class="lesson">
${opts.body}
    </div>

  </main>

  <footer class="cw-foot">
    ${prevHtml}
    <span class="cw-pager__index">${String(opts.chapter).padStart(2, '0')} / ${opts.total}</span>
    ${nextHtml}
  </footer>

</div>
<script src="../../../_shared/courseware-kit.js"></script>
<script src="../assets/components.js"></script>
</body>
</html>
`;
}

/* ---------- 4. 写 11 个主线页 ---------- */
const total = lessons.length;
const written: string[] = [];

lessons.forEach((lesson, i) => {
  const norm = normInner(lesson.html, i + 1);
  const file = SHORT[i][0] + '.html';
  const prev = i > 0 ? { file: SHORT[i - 1][0] + '.html', name: SHORT[i - 1][1] } : null;
  const next = i < lessons.length - 1
    ? { file: SHORT[i + 1][0] + '.html', name: SHORT[i + 1][1] }
    : { file: 'branches.html', name: '支线：常见混淆点' };

  fs.writeFileSync(
    path.join(PAGES, file),
    pageShell({
      chapter: i + 1,
      total,
      title: norm.title || lesson.title,
      lead: norm.lead,
      body: norm.body,
      prev,
      next,
    }),
    'utf8'
  );
  written.push(file + ' ← ' + (norm.title || lesson.title));
});

/* ---------- 5. 支线页 ---------- */
const branchKeys = Object.keys(branches);
const branchSections = branchKeys
  .map((key, i) => {
    const b = branches[key];
    return `    <section class="cw-card" id="${key}">
      <div class="cw-card__head">
        <h2 class="cw-card__title">${i + 1}. ${b.title}</h2>
        <span class="cw-badge cw-badge--warn">支线</span>
      </div>
      <div class="cw-card__body branch-content">
${b.body.replace(/^\s+/gm, '        ')}
      </div>
    </section>`;
  })
  .join('\n\n');

fs.writeFileSync(
  path.join(PAGES, 'branches.html'),
  pageShell({
    chapter: 11,
    total,
    title: '支线：常见混淆点',
    lead: '主线之外的 11 个易混概念。每条都对应主线页面上的「支线」按钮。',
    body: branchSections,
    prev: { file: '10-selfcheck.html', name: '知识自测' },
    next: { file: 'glossary.html', name: '术语速查' },
  }),
  'utf8'
);
written.push('branches.html ← ' + branchKeys.length + ' 条支线');

/* ---------- 6. 术语页 ---------- */
const idxNav = glossary
  .map(([term]) => '<a class="cw-btn cw-btn--ghost cw-btn--sm" href="#t-' + encodeURIComponent(term) + '">' + term + '</a>')
  .join('\n      ');

const termCards = glossary
  .map(([term, desc]) =>
    '      <div class="term" id="t-' + encodeURIComponent(term) + '" data-term="' + term + ' ' + desc.replace(/"/g, '&quot;') + '">\n        <b>' + term + '</b>\n        <span>' + desc + '</span>\n      </div>'
  )
  .join('\n');

fs.writeFileSync(
  path.join(PAGES, 'glossary.html'),
  pageShell({
    chapter: 12,
    total,
    title: '术语速查',
    lead: '搜索主线和支线中出现的核心术语。',
    body: `    <div class="cw-row">
      <input class="glossary-search" type="text" placeholder="搜索术语，如：HBM、UFS、Cache..." data-glossary-search>
    </div>

    <div class="cw-row">
      ${idxNav}
    </div>

    <div class="terms" data-glossary-list>
${termCards}
    </div>`,
    prev: { file: 'branches.html', name: '支线：常见混淆点' },
    next: null,
  }),
  'utf8'
);
written.push('glossary.html ← ' + glossary.length + ' 个术语');

/* ---------- 7. item.json ---------- */
const mainNodes = SHORT.map(([slug, name]) => ({
  slug,
  name,
  entry: 'pages/' + slug + '.html',
}));

const item = {
  name: '计算机组成部件',
  description: '教材模型到现代整机的三层认知',
  icon: 'Boxes',
  order: 2,
  main: 'pages/00-overview.html',
  children: [
    ...mainNodes.slice(0, 10),
    {
      slug: 'extras',
      name: '支线与速查',
      description: '易混概念 11 条 + 术语表',
      children: [
        { slug: 'branches', name: '支线：常见混淆点', entry: 'pages/branches.html' },
        { slug: 'glossary', name: '术语速查', entry: 'pages/glossary.html' },
      ],
    },
    mainNodes[10],
  ],
};

fs.writeFileSync(path.join(ROOT, 'item.json'), JSON.stringify(item, null, 2) + '\n', 'utf8');

fs.writeFileSync(
  path.join(ROOT, 'index.html'),
  `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>计算机组成部件</title>
<meta http-equiv="refresh" content="0;url=pages/00-overview.html">
<script>location.replace('pages/00-overview.html');</script>
</head>
<body style="margin:0;font-family:'Microsoft YaHei',sans-serif;background:#ffffff;color:#232019">
<p style="padding:24px;font-size:14px">正在打开课件……若没有自动跳转，请点<a href="pages/00-overview.html" style="color:#2a6fbb">这里</a>。</p>
</body>
</html>
`,
  'utf8'
);

console.log(written.join('\n'));
console.log('item.json 子节点 ' + item.children.length + ' 个（含 1 个二级分组）');
