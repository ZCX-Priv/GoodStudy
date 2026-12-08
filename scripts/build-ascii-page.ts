/**
 * ascii 课件：单文件落地页 → 单文件章节长页。
 *
 * 输入：.cache/originals/ascii.html（原始存档）+ .cache/analysis/ascii.js（原内联脚本）
 * 输出：
 *   resources/01-computer-basics/ascii/index.html
 *   resources/01-computer-basics/ascii/assets/ascii.js
 *
 * 处理：
 *   1. hero（#top）+ 4 个 section 切成 5 章
 *   2. 删顶栏（品牌 / 页内导航 / 大字模式 / 主题开关）、跳到正文链接、页脚
 *   3. eyebrow（英文引导行）与 section-index（"01 / ASCII"）删除
 *   4. h2 → cw-chapter__title，h2 下的说明 p → cw-chapter__desc，section-tag → cw-badge
 *   5. 正文其余部分原样搬运（concept-card / tool-panel / converter-shell / memory-strip / quiz-shell …）
 *   6. JS 删三段：主题切换、大字模式、页内导航高亮（IntersectionObserver）
 *
 * 用法：bun scripts/build-ascii-page.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = '.cache/originals/ascii.html';
const JS_SRC = '.cache/analysis/ascii.js';
const OUT_DIR = 'resources/01-computer-basics/ascii';

const CHAPTERS = [
  { id: 'char-experiment', title: '每个字符都有自己的编号', desc: '输入一个字符，看它的十进制、十六进制、八进制与二进制。计算机只认识 0 和 1，字符是靠编号存进去的。', source: 'hero' },
  { id: 'char-map', title: '先建立一幅“字符地图”', desc: 'ASCII 是一份字符与整数之间的对照表。看见字符时查编号，看见编号时查字符，这就是编码与解码。', source: 'learn' },
  { id: 'bidirectional', title: '编码与解码，互相验证', desc: '左边把字符串拆成字符编号，右边把编号还原为字符串。', source: 'converter' },
  { id: 'chinese-encoding', title: '超出 127，中文怎样存', desc: 'Unicode 负责给全世界的字符编号；UTF-8、UTF-16 负责把编号变成实际字节。GBK 是另一套常见的中文编码方案。', source: 'chinese' },
  { id: 'practice', title: '六道题，检查是否真的会了', desc: '不用背完整张表。理解字符、码点、编码和字节之间的关系，就掌握了最重要的部分。', source: 'quiz' },
];

/* ---------- 工具：按标签计数提取块 ---------- */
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

/** 提取顶层 div（class 或 id 定位） */
function findDivByAttr(html: string, attrPattern: string): { start: number; block: string } | null {
  const re = new RegExp('<div[^>]*' + attrPattern + '[^>]*>', 'i');
  const m = re.exec(html);
  if (!m) return null;
  const { block } = extractBlock(html, m.index, 'div');
  return { start: m.index, block };
}

/** 把 section-heading 压平成 cw-chapter 的标题区 */
function flattenHeading(sectionHtml: string): { html: string; title: string } {
  const start = sectionHtml.indexOf('<div class="section-heading"');
  if (start < 0) return { html: sectionHtml, title: '' };
  const { block, end: blockEnd } = extractBlock(sectionHtml, start, 'div');

  const h2Match = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  const pMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const tagMatch = block.match(/<span class="section-tag"[^>]*>([\s\S]*?)<\/span>/i);

  const titleInner = h2Match ? h2Match[1].trim() : '';
  const descInner = pMatch ? pMatch[1].trim() : '';
  const badge = tagMatch ? tagMatch[1].trim() : '';

  const replacement = [
    '<h2 class="cw-chapter__title">' + titleInner + '</h2>',
    badge ? '<p class="ascii-badges"><span class="cw-badge">' + badge + '</span></p>' : '',
    descInner ? '<p class="cw-chapter__desc">' + descInner + '</p>' : '',
  ].filter(Boolean).join('\n');

  return { html: sectionHtml.slice(0, start) + replacement + sectionHtml.slice(blockEnd), title: titleInner };
}

/* ---------- 读存档 ---------- */
const html = fs.readFileSync(SRC, 'utf8');

/* hero：<div id="top" class="hero"> */
const heroFound = findDivByAttr(html, 'class="hero"');
if (!heroFound) throw new Error('找不到 hero');

let hero = heroFound.block;
/* 删 eyebrow（英文引导行） */
hero = hero.replace(/<div class="eyebrow"[\s\S]*?<\/div>\s*/i, '');
/* 删 lab-topline（"EXPERIMENT 00 / 键盘侦探" 与 "LIVE" 这类英文装置标签） */
hero = hero.replace(/<div class="lab-topline">[\s\S]*?<\/div>\s*/i, '');
/* h1 交给章节标题，正文里不留重复标题 */
hero = hero.replace(/<h1[\s\S]*?<\/h1>\s*/i, '');
/* hero-actions 的两个锚点按钮：保留，转设计系统按钮 */
hero = hero.split('class="btn secondary"').join('class="cw-btn"');
hero = hero.split('class="btn"').join('class="cw-btn cw-btn--primary"');
/* hero-stats 统计条 → 一行小徽标（不做大数字展示，docs/07 §2） */
hero = hero.replace(/<div class="hero-stats"[\s\S]*?<\/div>\s*(?=<div class="keyboard-lab")/i, (block) => {
  const items = [...block.matchAll(/<div class="hero-stat"><strong>([\s\S]*?)<\/strong><span>([\s\S]*?)<\/span><\/div>/g)];
  const tags = items.map((m) => '<span class="cw-badge">' + m[1].trim() + ' ' + m[2].trim() + '</span>').join('\n');
  return '<p class="ascii-badges">' + tags + '</p>\n';
});

/* ---------- 各 section ---------- */
const sectionIds = ['learn', 'converter', 'chinese', 'quiz'];
const sections: Array<{ id: string; block: string }> = [];
for (const id of sectionIds) {
  const marker = 'id="' + id + '"';
  const at = html.indexOf(marker);
  if (at < 0) throw new Error('找不到 section #' + id);
  const sectionStart = html.lastIndexOf('<section', at);
  const { block } = extractBlock(html, sectionStart, 'section');
  sections.push({ id, block });
}

/* toast 元素（JS 用它做复制提示），挂在页面末尾 */
const toastMatch = html.match(/<div class="toast" id="toast"[^>]*><\/div>/);
const toast = toastMatch ? toastMatch[0] : '';

/* ---------- 组装章节 ---------- */
const chapterHtml = CHAPTERS.map((chapter, index) => {
  let content = '';
  if (chapter.source === 'hero') {
    content = hero;
  } else {
    const found = sections.find((s) => s.id === chapter.source);
    if (!found) throw new Error('章节 ' + chapter.id + ' 找不到来源 section');
    let block = found.block;
    const flat = flattenHeading(block);
    block = flat.html;
    /* 外层 section 改成 div：保留 class 作为样式钩子，去掉可能与章节 id 重复的 id */
    block = block
      .replace(/^\s*<section([^>]*)>/i, (_m, attrs) => '<div' + String(attrs).replace(/\sid="[^"]*"/i, '').replace(/\saria-labelledby="[^"]*"/i, '') + '>')
      .replace(/<\/section>\s*$/i, '</div>');
    content = block;
  }

  return [
    '    <section class="cw-chapter" id="' + chapter.id + '" data-title="' + chapter.title + '" data-desc="' + chapter.desc + '">',
    '      <span class="cw-chapter__index">第 ' + (index + 1) + ' 章 / 共 ' + CHAPTERS.length + ' 章</span>',
    content.trim(),
    '    </section>',
  ].join('\n');
});

/* 内联间距交给 css 统一管（docs/01 §6：间距只能来自令牌） */
const page0 = chapterHtml.join('\n\n').split(' style="margin-bottom:10px"').join('');
const chapterHtmlClean = [page0];

const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ASCII 字符集 · 计算机基础</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/ascii.css">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">ASCII 字符集</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">共 ${CHAPTERS.length} 章</li>
    </ol>
    <h1 class="cw-title">ASCII 字符集</h1>
    <p class="cw-lead">字符与编码的双向转换：字符怎样变成编号，编号又怎样变回字符。</p>
  </header>

  <main class="cw-body">

${chapterHtmlClean[0]}

  </main>

</div>
${toast}
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/ascii.js"></script>
</body>
</html>
`;

fs.mkdirSync(path.join(OUT_DIR, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), page, 'utf8');

/* ---------- JS：删三段与删掉的 DOM 对应的逻辑 ---------- */
let js = fs.readFileSync(JS_SRC, 'utf8');

const removals: Array<{ label: string; from: string; to: string }> = [
  {
    label: '主题切换（宿主接管）',
    from: '      // 阅读设置只影响当前浏览器；禁用本地存储时课件仍可正常使用。',
    to: '      $("#presentationToggle").addEventListener("click", event => {',
  },
  {
    label: '页内导航高亮（IntersectionObserver）',
    from: '      const observedSections = ["learn", "converter", "chinese", "quiz"];',
    to: '      // Hero：非 ASCII 字符明确显示 Unicode 码点',
  },
];

for (const removal of removals) {
  const start = js.indexOf(removal.from);
  if (start < 0) throw new Error('JS 删除锚点找不到：' + removal.label + '（start）');
  const end = js.indexOf(removal.to, start);
  if (end < 0) throw new Error('JS 删除锚点找不到：' + removal.label + '（end）');
  js = js.slice(0, start) + js.slice(end);
}

/* 大字模式那段单独删（它的终点是 }); 后接空行） */
const presentationStart = js.indexOf('      $("#presentationToggle").addEventListener("click", event => {');
if (presentationStart >= 0) {
  const presentationEnd = js.indexOf('\n\n', presentationStart);
  js = js.slice(0, presentationStart) + js.slice(presentationEnd + 1);
}

/* 顶部加说明 */
js = `/*
 * ASCII 字符集 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/ascii 的原内联脚本（存档 .cache/originals/ascii.html）。
 *
 * 相对原版只删了三段，其余逻辑（字符实验、ASCII 全表、双向转换、编码实验、练习判分）逐行未改：
 *   1. 主题切换（setTheme / #themeToggle / localStorage['character-lab-theme']）—— 主题交宿主与 theme-boot.js
 *   2. 大字模式（#presentationToggle 与 body.presentation）—— 与字号令牌封闭冲突，已按计划删除
 *   3. 页内导航高亮（IntersectionObserver → [data-nav]）—— 章节导航交宿主侧栏
 */
` + js;

fs.writeFileSync(path.join(OUT_DIR, 'assets', 'ascii.js'), js, 'utf8');

/* ---------- 追加章节化补充样式（幂等） ---------- */
const EXTRA_MARK = '/* ---------- 章节化补充（build-ascii-page.ts 追写） ---------- */';
const EXTRA_CSS = `
${EXTRA_MARK}
/* 章节内的内容节奏：单一来源，页面不写 margin */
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

/* hero-stats 降级成一行小徽标（不做大数字开场） */
.ascii-badges {
  margin: var(--sp-2) 0 0;
}

.ascii-badges .cw-badge {
  margin: 0 var(--sp-2) var(--sp-2) 0;
}

/* 小节引导语（原 .eyebrow）：中文短句，不是英文对仗行 */
.eyebrow {
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
  color: var(--text-dim);
  margin-bottom: var(--sp-2);
}

/* 工具区小标题 */
.tool-label {
  margin-bottom: var(--sp-2);
  font-size: var(--fs-xs);
  color: var(--text-faint);
}
`;
const cssPath = path.join(OUT_DIR, 'assets', 'ascii.css');
if (fs.existsSync(cssPath)) {
  let css = fs.readFileSync(cssPath, 'utf8');
  const cut = css.indexOf(EXTRA_MARK);
  if (cut >= 0) css = css.slice(0, cut);
  fs.writeFileSync(cssPath, css.replace(/\s+$/, '') + '\n' + EXTRA_CSS, 'utf8');
}

/* ---------- 报告 ---------- */
console.log('生成 ' + path.join(OUT_DIR, 'index.html') + '（' + Buffer.byteLength(page, 'utf8') + ' 字节）');
console.log('章节 ' + CHAPTERS.length + ' 个：' + CHAPTERS.map((c) => c.id).join(' / '));
console.log('JS ' + Buffer.byteLength(js, 'utf8') + ' 字节（删掉主题切换 / 大字模式 / 导航高亮）');
const leftovers = [...page.matchAll(/class="(eyebrow|section-index|section-heading|site-header|main-nav|progress-bar)"/g)].map((m) => m[1]);
console.log('残留装潢类：' + (leftovers.length ? [...new Set(leftovers)].join(', ') : '无'));
const inline = [...page.matchAll(/style="[^"]*"/g)].map((m) => m[0]);
console.log('内联样式：' + (inline.length ? inline.join(' ') : '无'));
const lab = [...page.matchAll(/class="lab-topline"|EXPERIMENT/g)].map((m) => m[0]);
console.log('装置标签：' + (lab.length ? lab.join(', ') : '无'));
