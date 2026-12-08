/**
 * gui（窗口 / 图形界面）课件：侧栏式落地页 → 单文件章节长页。
 *
 * 输入：.cache/originals/gui.html（原始存档）
 * 输出：resources/01-computer-basics/gui/index.html
 *
 * 处理要点：
 *   1. 删左侧 aside.sidebar 的「品牌 / 帮助」与 main > header.topbar 的「面包屑 / 头像」
 *   2. 但侧栏里的三块功能要保住，否则交互就断了：
 *      - nav[data-view]：课程概览 / 交互探索 / 巩固练习 / 知识手册 的视图切换
 *      - .chapter-list[data-jump]：本节学习路径（01/02/03）
 *      - .progress-card：我的学习进度（#learnCount / #learnProgress / #progressCopy）
 *      三项整体搬进第 2 章（GUI Lab）的顶部
 *   3. div.content 拆成 3 章：hero / section.lab / section.bottom-section
 *   4. dialog（设置、帮助、确认）与 toast 保留在页面末尾，不放进章节（它们由 JS 开关）
 *   5. JS 一行不改：它只用 document/window 级事件与 data-* 委托，删掉的元素不会被引用
 *
 * 用法：bun scripts/build-gui-page.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = '.cache/originals/gui.html';
const OUT_DIR = 'resources/01-computer-basics/gui';

const CHAPTERS = [
  { id: 'overview', title: '从一次点击，认识图形界面', desc: '点击、拖动、试一试。在这个小小的桌面里，发现你与计算机对话的方式。' },
  { id: 'gui-lab', title: 'GUI Lab：探索与练习', desc: '在自由探索中点击界面区域并阅读右侧解释；进入闯关练习检验掌握程度。' },
  { id: 'knowledge-cards', title: '三层学习目标', desc: '观察、操作、理解：先看清结构，再亲手试，最后用练习检验。' },
];

/* ---------- 工具 ---------- */
function extractBlock(html: string, startIdx: number, tag: string): { block: string; end: number } {
  const closeTag = '</' + tag + '>';
  let depth = 0;
  let i = startIdx;
  let end = -1;
  while (i < html.length) {
    const no = html.indexOf('<' + tag, i);
    const nc = html.indexOf(closeTag, i);
    if (nc < 0) break;
    if (no >= 0 && no < nc) {
      depth += 1;
      i = no + tag.length + 1;
    } else {
      depth -= 1;
      i = nc + closeTag.length;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) throw new Error('未闭合的 <' + tag + '>，起点 ' + startIdx);
  return { block: html.slice(startIdx, end), end };
}

function stripTags(input: string): string {
  return input.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

const html = fs.readFileSync(SRC, 'utf8');

/* ---------- 侧栏里要保住的三块 ---------- */
const asideAt = html.indexOf('<aside class="sidebar"');
if (asideAt < 0) throw new Error('找不到 aside.sidebar');
const aside = extractBlock(html, asideAt, 'aside').block;

const navAt = aside.indexOf('<nav class="nav"');
const nav = navAt >= 0 ? extractBlock(aside, navAt, 'nav').block : '';

const chapterAt = aside.indexOf('<div class="chapter"');
const chapterList = chapterAt >= 0 ? extractBlock(aside, chapterAt, 'div').block : '';

const progressIdx = aside.indexOf('progress-card');
let progress = '';
if (progressIdx >= 0) {
  const start = aside.lastIndexOf('<div', progressIdx);
  progress = extractBlock(aside, start, 'div').block;
}
if (!nav || !chapterList || !progress) throw new Error('侧栏三块没有全部取到');

/* 进度条的内联宽度交给 JS 控制，去掉 style 里的 0% 不影响（JS 会写回） */
progress = progress.replace(/\sstyle="width:0%"/g, '');

/* ---------- content 里的三块 ---------- */
const heroRe = /<div class="hero">/;
const heroMatch = heroRe.exec(html);
if (!heroMatch) throw new Error('找不到 div.hero');
let hero = extractBlock(html, heroMatch.index, 'div').block;

/* hero：h1 交给章节标题，p 交给导语 */
const heroTitle = stripTags((hero.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]);
hero = hero.replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '');
hero = hero.replace(/<p[^>]*>([\s\S]*?)<\/p>\s*(?=<span class="hero-chip")/i, (_m, content) => {
  return '<p class="cw-chapter__desc">' + content.trim() + '</p>\n';
});
if (!heroTitle) throw new Error('hero 里没有 h1');

const labAt = html.indexOf('<section class="lab"');
if (labAt < 0) throw new Error('找不到 section.lab');
const lab = extractBlock(html, labAt, 'section').block;

const bottomAt = html.indexOf('<section class="bottom-section"');
if (bottomAt < 0) throw new Error('找不到 section.bottom-section');
let bottom = extractBlock(html, bottomAt, 'section').block;
/* 该节的小标题区压平成章节描述 */
bottom = bottom.replace(/<div class="section-heading">([\s\S]*?)<\/div>\s*(?=<div class="learning-cards")/i, (_m, inner) => {
  const h2 = (inner.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [, ''])[1];
  return h2 ? '<h2 class="cw-chapter__title">' + h2.trim() + '</h2>\n' : '';
});

/* ---------- 对话框与 toast：保留在页面末尾 ---------- */
const dialogs: string[] = [];
for (const id of ['settingsDialog', 'helpDialog', 'confirmDialog']) {
  const at = html.indexOf('id="' + id + '"');
  if (at < 0) continue;
  const start = html.lastIndexOf('<dialog', at);
  if (start < 0) continue;
  dialogs.push(extractBlock(html, start, 'dialog').block);
}
const toastMatch = html.match(/<div[^>]*id="toast"[^>]*><\/div>/);
const toast = toastMatch ? toastMatch[0] : '';
if (!toast) console.warn('警告：没取到 toast 元素，JS 提示会报错');

/* ---------- 章节内容 ---------- */
const labChapter = [
  '/* 视图切换：原侧栏导航，功能不变 */',
  nav,
  chapterList,
  lab,
].filter((s) => s && !s.startsWith('/*')).join('\n');

function cleanInline(input: string): string {
  return input
    .split(' style="margin-top:19px"').join('')
    .split(' style="font-size:12px;margin-bottom:20px"').join('')
    .split(' style="font-size:9px;opacity:.6"').join('')
    .replace(/ style="font-size:\d+px[^"]*"/g, '')
    .replace(/ style="margin[^"]*"/g, '');
}

const sections = [
  { meta: CHAPTERS[0], body: hero + '\n' + progress },
  { meta: CHAPTERS[1], body: labChapter },
  { meta: CHAPTERS[2], body: bottom },
];

const chapterHtml = sections.map((section, index) => [
  '    <section class="cw-chapter" id="' + section.meta.id + '" data-title="' + section.meta.title + '" data-desc="' + section.meta.desc + '">',
  '      <span class="cw-chapter__index">第 ' + (index + 1) + ' 章 / 共 ' + sections.length + ' 章</span>',
  cleanInline(section.body.trim()),
  '    </section>',
].join('\n'));

const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>窗口 · 图形界面探索</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/gui.css">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">窗口</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">共 ${sections.length} 章</li>
    </ol>
    <h1 class="cw-title">图形界面与窗口</h1>
    <p class="cw-lead">窗口、菜单、对话框：用一次点击认识图形界面。</p>
  </header>

  <main class="cw-body">

${chapterHtml.join('\n\n')}

  </main>

</div>
${dialogs.map(cleanInline).join('\n')}
${toast}
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/gui.js"></script>
</body>
</html>
`;

fs.mkdirSync(path.join(OUT_DIR, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), page, 'utf8');

/* ---------- JS：原样搬运（一行不改） ---------- */
const js = fs.readFileSync('.cache/analysis/gui.js', 'utf8');
const header = `/*
 * 窗口 / 图形界面 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/gui 的原内联脚本（存档 .cache/originals/gui.html）。
 * 逻辑一行未改：本脚本只用 document / window 级事件与 [data-*] 委托，
 * 删掉的品牌块与页内面包屑不参与任何逻辑；
 * 视图切换（[data-view]）、学习路径（[data-jump]）、学习进度（#learnCount / #learnProgress / #progressCopy）
 * 三块原样搬进了第 2 章，所以交互保持完整。
 */
`;
fs.writeFileSync(path.join(OUT_DIR, 'assets', 'gui.js'), header + js, 'utf8');

/* ---------- 追加补充样式 ---------- */
const EXTRA_MARK = '/* ---------- 章节化补充（build-gui-page.ts 追写） ---------- */';
const EXTRA_CSS = `
${EXTRA_MARK}
.cw-chapter > * + * {
  margin-top: var(--sp-4);
}

.cw-chapter__index + * {
  margin-top: 0;
}

.cw-chapter__title + * {
  margin-top: var(--sp-3);
}

.cw-chapter__desc + * {
  margin-top: var(--sp-5);
}

/* 原侧栏导航搬进正文：变成一条横向视图切换条 */
.nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: var(--sp-2);
  background-color: var(--bg-cat);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.nav > button {
  display: inline-flex;
  align-items: center;
  margin: 0 var(--sp-2) var(--sp-1) 0;
  padding: var(--sp-1) var(--sp-3);
  font-size: var(--fs-sm);
  color: var(--text-dim);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
}

.nav > button:hover {
  color: var(--text);
  background-color: var(--hover);
}

.nav > button.active {
  color: var(--accent);
  background-color: var(--accent-soft);
  border-color: var(--accent-soft);
  font-weight: 600;
}

.nav .nav-dot {
  display: none;
}

.nav .nav-text {
  margin-left: var(--sp-1);
}

/* 本节学习路径：横向小按钮 */
.chapter {
  padding: var(--sp-3);
  background-color: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.chapter > p {
  margin-bottom: var(--sp-2);
  font-size: var(--fs-xs);
  color: var(--text-faint);
}

.chapter-list {
  display: flex;
  flex-wrap: wrap;
}

.chapter-list > button {
  margin: 0 var(--sp-2) var(--sp-1) 0;
  padding: var(--sp-1) var(--sp-3);
  font-size: var(--fs-sm);
  color: var(--text);
  background-color: var(--bg-cat);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.chapter-list > button:hover {
  border-color: var(--accent);
  color: var(--accent);
}

/* 学习进度卡 */
.progress-card {
  padding: var(--sp-3) var(--sp-4);
  background-color: var(--bg-cat);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.progress-card .topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-sm);
  color: var(--text-dim);
}

.progress-card .topline b {
  color: var(--accent);
}

.progress-card .track {
  height: 4px;
  margin: var(--sp-2) 0;
  background-color: var(--border);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.progress-card .track > span {
  display: block;
  height: 100%;
  background-color: var(--accent-fill);
}

.progress-card p {
  font-size: var(--fs-xs);
  color: var(--text-faint);
}
`;
const cssPath = path.join(OUT_DIR, 'assets', 'gui.css');
if (fs.existsSync(cssPath)) {
  let css = fs.readFileSync(cssPath, 'utf8');
  const cut = css.indexOf(EXTRA_MARK);
  if (cut >= 0) css = css.slice(0, cut);
  fs.writeFileSync(cssPath, css.replace(/\s+$/, '') + '\n' + EXTRA_CSS, 'utf8');
}

/* ---------- 报告 ---------- */
console.log('生成 ' + path.join(OUT_DIR, 'index.html') + '（' + Buffer.byteLength(page, 'utf8') + ' 字节）');
console.log('章节 ' + sections.length + '：' + CHAPTERS.map((c) => c.id).join(' / '));
console.log('保留：nav ' + nav.length + ' 字节 / chapter-list ' + chapterList.length + ' 字节 / progress ' + progress.length + ' 字节 / dialog ' + dialogs.length + ' 个 / toast ' + (toast ? '有' : '无'));
const inline = [...page.matchAll(/style="[^"]*"/g)].map((m) => m[0]);
console.log('内联样式：' + (inline.length ? inline.length + ' 处 → ' + inline.slice(0, 4).join(' ') : '无'));
