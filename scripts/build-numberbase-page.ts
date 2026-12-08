/**
 * numberbase（数制）课件：单文件落地页 → 单文件章节长页。
 *
 * 输入：.cache/originals/numberbase/（原始存档：index.html / styles.css / converter.js / app.js）
 * 输出：
 *   resources/01-computer-basics/numberbase/index.html
 *   resources/01-computer-basics/numberbase/assets/numberbase.js
 *
 * 处理要点：
 *   1. hero（#top）+ 5 个 section 切成 6 章
 *   2. 删顶栏（品牌 / 页内导航 / CTA）、页脚
 *   3. section-kicker（"FIRST, THE BASICS" 这类英文引导行）与 section-number（01/02）删除
 *   4. h1/h2 → cw-chapter__title，说明段 → cw-chapter__desc
 *   5. hero-stats 统计条 → 一行小徽标
 *   6. converter.js 与 app.js 原样合并进 assets/numberbase.js（两个文件的逻辑一行未改）
 *
 * 用法：bun scripts/build-numberbase-page.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = '.cache/originals/numberbase';
const OUT_DIR = 'resources/01-computer-basics/numberbase';

const CHAPTERS = [
  { id: 'same-number', title: '同一个数，换种方式看懂', desc: '二进制、十进制、十六进制不是三个不同的数，而是同一数值的三种写法。', source: 'hero' },
  { id: 'counting-rules', title: '进制，是一套计数规则', desc: '基数决定有多少种数码，位权决定每个位置值多少。', source: 'concepts' },
  { id: 'sync-lab', title: '换一个数，三种表示一起变', desc: '在任意一张卡片中输入，另外两张会同步更新。支持 0–65535 的非负整数。', source: 'lab' },
  { id: 'weight-method', title: '权值法：把每一位的价值算清楚', desc: '二进制、十六进制与十进制互转，都沿同一条思路：找位权，算贡献，再组合。', source: 'weight' },
  { id: 'nibble-bridge', title: '4 位一组，二进制与十六进制直接互译', desc: '因为 16 = 2⁴，一个十六进制位恰好对应四个二进制位。组内只看 8、4、2、1。', source: 'bridge' },
  { id: 'practice', title: '六条路径，各练一次', desc: '先想方法，再填答案；答错也会看到完整解析。', source: 'practice' },
];

/* ---------- 工具 ---------- */
function extractBlock(html: string, startIdx: number, tag: string): { block: string; end: number } {
  const closeTag = '</' + tag + '>';
  let depth = 0;
  let i = startIdx;
  let end = -1;
  while (i < html.length) {
    const nextOpen = html.indexOf('<' + tag, i);
    const nextClose = html.indexOf(closeTag, i);
    if (nextClose < 0) break;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + tag.length + 1;
    } else {
      depth -= 1;
      i = nextClose + closeTag.length;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) throw new Error('未闭合的 <' + tag + '>，起点 ' + startIdx);
  return { block: html.slice(startIdx, end), end };
}

/** section-heading → cw-chapter 标题区（丢掉 section-number 与英文 kicker） */
function flattenHeading(sectionHtml: string): string {
  const start = sectionHtml.indexOf('<div class="section-heading');
  if (start < 0) return sectionHtml;
  const { block, end } = extractBlock(sectionHtml, start, 'div');

  const h2Match = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  const descMatch = block.match(/<p(?! class="section-kicker")[^>]*>([\s\S]*?)<\/p>\s*<\/div>\s*<\/div>/i)
    || block.match(/<p(?! class="section-kicker")[^>]*>([\s\S]*?)<\/p>/i);

  const parts = ['<h2 class="cw-chapter__title">' + (h2Match ? h2Match[1].trim() : '') + '</h2>'];
  if (descMatch) parts.push('<p class="cw-chapter__desc">' + descMatch[1].trim() + '</p>');

  return sectionHtml.slice(0, start) + parts.join('\n') + sectionHtml.slice(end);
}

/* ---------- 读存档 ---------- */
const html = fs.readFileSync(path.join(SRC_DIR, 'index.html'), 'utf8');

/* hero：<section class="hero" id="top"> */
const heroAt = html.indexOf('<section class="hero"');
if (heroAt < 0) throw new Error('找不到 hero');
const heroBlock = extractBlock(html, heroAt, 'section').block;

let hero = heroBlock;
/* 删 eyebrow（课程定位标签） */
hero = hero.replace(/<p class="eyebrow"[\s\S]*?<\/p>\s*/i, '');
/* h1 交给章节标题 */
hero = hero.replace(/<h1[\s\S]*?<\/h1>\s*/i, '');
/* 按钮类名对齐设计系统 */
hero = hero.split('class="button button-primary"').join('class="cw-btn cw-btn--primary"');
hero = hero.split('class="button"').join('class="cw-btn"');
hero = hero.split('class="text-link"').join('class="cw-btn cw-btn--ghost"');
/* 统计条 → 一行小徽标 */
hero = hero.replace(/<dl class="hero-stats"[\s\S]*?<\/dl>/i, (block) => {
  const items = [...block.matchAll(/<div><dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd><\/div>/g)];
  const tags = items.map((m) => '<span class="cw-badge">' + m[1].trim() + ' ' + m[2].trim() + '</span>').join('\n');
  return '<p class="nb-badges">' + tags + '</p>';
});
/* hero：保留 section 标签的 class 作为样式钩子，只去掉 id */
hero = hero
  .replace(/^\s*<section([^>]*)>/i, (_m, attrs) => '<div' + String(attrs).replace(/\sid="[^"]*"/i, '') + '>')
  .replace(/<\/section>\s*$/i, '</div>');

/* ---------- 各 section ---------- */
const sections: Record<string, string> = {};
for (const id of ['concepts', 'lab', 'weight', 'bridge', 'practice']) {
  const at = html.indexOf('id="' + id + '"');
  if (at < 0) throw new Error('找不到 section #' + id);
  const start = html.lastIndexOf('<section', at);
  let block = extractBlock(html, start, 'section').block;
  block = flattenHeading(block);
  /* 外层 section 改成 div：保留 class 作为样式钩子 */
  block = block
    .replace(/^\s*<section([^>]*)>/i, (_m, attrs) => '<div' + String(attrs).replace(/\sid="[^"]*"/i, '').replace(/\saria-labelledby="[^"]*"/i, '') + '>')
    .replace(/<\/section>\s*$/i, '</div>');
  sections[id] = block;
}

/* ---------- 组装 ---------- */
const chapterHtml = CHAPTERS.map((chapter, index) => {
  const content = chapter.source === 'hero' ? hero : sections[chapter.source];
  if (!content) throw new Error('章节 ' + chapter.id + ' 缺内容');
  return [
    '    <section class="cw-chapter" id="' + chapter.id + '" data-title="' + chapter.title + '" data-desc="' + chapter.desc + '">',
    '      <span class="cw-chapter__index">第 ' + (index + 1) + ' 章 / 共 ' + CHAPTERS.length + ' 章</span>',
    content.trim(),
    '    </section>',
  ].join('\n');
});

const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>数制 · 计算机基础</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/numberbase.css">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">数制</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">共 ${CHAPTERS.length} 章</li>
    </ol>
    <h1 class="cw-title">二进制、十进制与十六进制</h1>
    <p class="cw-lead">同一数值的三种写法，以及它们之间的六条转换路径。</p>
  </header>

  <main class="cw-body">

${chapterHtml.join('\n\n')}

  </main>

</div>
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/numberbase.js"></script>
</body>
</html>
`;

fs.mkdirSync(path.join(OUT_DIR, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), page, 'utf8');

/* ---------- JS：两个原文件原样合并 ---------- */
const converter = fs.readFileSync(path.join(SRC_DIR, 'converter.js'), 'utf8');
const app = fs.readFileSync(path.join(SRC_DIR, 'app.js'), 'utf8');
const js = `/*
 * 数制 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/numberbase 的 converter.js 与 app.js（存档 .cache/originals/numberbase/）。
 * 两个文件原样合并，逻辑一行未改：
 *   - converter.js：纯数值转换（toBase / groupBinary / parseInput），浏览器下挂 window.BaseConverter
 *   - app.js：三卡联动、权值法、8421 法、六条路径练习
 *
 * 本课件没有主题开关，也没有页内导航高亮，因此不需要删任何逻辑。
 */

/* ===== converter.js ===== */
${converter}

/* ===== app.js ===== */
${app}
`;
fs.writeFileSync(path.join(OUT_DIR, 'assets', 'numberbase.js'), js, 'utf8');

/* ---------- 追加补充样式 ---------- */
const EXTRA_MARK = '/* ---------- 章节化补充（build-numberbase-page.ts 追写） ---------- */';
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

.nb-badges {
  margin: var(--sp-2) 0 0;
}

.nb-badges .cw-badge {
  margin: 0 var(--sp-2) var(--sp-2) 0;
}

/* 实心强调按钮/标记上的文字 */
.button-primary,
.preset-group button:hover,
.preset-group button.active,
.quiz-dot.correct,
.number-card.is-invalid input {
  color: var(--accent-fg);
}

/* 深色面板统一成随主题翻转的面板底（原 .section-lab / .quiz-sidebar） */
.section-heading-light .section-kicker {
  color: var(--text-dim);
}

/* 章节标题里的强调字（原 h1 的 .marker）不再单独着色 */
.marker {
  color: inherit;
}
`;
const cssPath = path.join(OUT_DIR, 'assets', 'numberbase.css');
if (fs.existsSync(cssPath)) {
  let css = fs.readFileSync(cssPath, 'utf8');
  const cut = css.indexOf(EXTRA_MARK);
  if (cut >= 0) css = css.slice(0, cut);
  fs.writeFileSync(cssPath, css.replace(/\s+$/, '') + '\n' + EXTRA_CSS, 'utf8');
}

/* ---------- 报告 ---------- */
console.log('生成 ' + path.join(OUT_DIR, 'index.html') + '（' + Buffer.byteLength(page, 'utf8') + ' 字节）');
console.log('章节 ' + CHAPTERS.length + '：' + CHAPTERS.map((c) => c.id).join(' / '));
console.log('JS ' + Buffer.byteLength(js, 'utf8') + ' 字节（converter.js + app.js 原样合并）');
const kickers = [...page.matchAll(/class="section-kicker"|class="section-number"/g)].map((m) => m[0]);
console.log('残留英文引导行/编号：' + (kickers.length ? kickers.join(' ') : '无'));
const inline = [...page.matchAll(/style="[^"]*"/g)].map((m) => m[0]);
console.log('内联样式：' + (inline.length ? inline.join(' ') : '无'));
