#!/usr/bin/env bun
/**
 * 把「实训指导书」四页（dynamicbasic / dynamicadvanced / staticadvanced / cepractice）从原站存档
 * 重建成设计系统长页。
 *
 * 为什么用脚本而不是手写：
 *   四页正文合计 50 章、约 290 个内容块，手写必然改写文字。本脚本只做「结构换壳 + 类名映射」，
 *   文本节点逐字搬运，保真度可机器验证。
 *
 * 正文来源：
 *   - dynamicbasic：正文在 <script> 的 S[0..12] 字符串里（原页运行时注入 DOM）
 *   - 其余三页：正文在 <template id="step-tmpl-N"> 里（原页按步切换显示）
 *
 * 用法：
 *   bun scripts/build-guide-pages.ts --analyze   只统计，不写文件
 *   bun scripts/build-guide-pages.ts             生成四页 index.html
 */
import fs from 'node:fs';
import path from 'node:path';
import newFunction from 'node:vm';

const CACHE = '.cache/originals';
const OUT = 'resources/05-malware';
const analyzeOnly = process.argv.indexOf('--analyze') >= 0;

const SLUGS = ['dynamicbasic', 'dynamicadvanced', 'staticadvanced', 'cepractice'];

const TITLES: Record<string, string> = {
  dynamicbasic: '动态分析基础技术',
  dynamicadvanced: '动态分析高级技术实训',
  staticadvanced: '静态分析高级技术',
  cepractice: 'Cheat Engine 内存搜索与修改实战',
};

/* emoji → lucide（名字必须在 src/lib/icons.tsx 白名单内） */
const ICON_MAP: Record<string, string> = {
  '🎯': 'Target',
  '🛠': 'Wrench',
  '🛠️': 'Wrench',
  '🔧': 'Wrench',
  '🔬': 'FlaskConical',
  '🧪': 'FlaskConical',
  '📦': 'Package',
  '💻': 'Laptop',
  '🖥': 'Monitor',
  '🖥️': 'Monitor',
  '⚠': 'TriangleAlert',
  '⚠️': 'TriangleAlert',
  '💡': 'Lightbulb',
  '📌': 'Tag',
  '🔍': 'Search',
  '🔎': 'Search',
  '📝': 'FileText',
  '📄': 'FileText',
  '📁': 'Folder',
  '🗂': 'FolderTree',
  '🗂️': 'FolderTree',
  '⚙': 'Settings',
  '⚙️': 'Settings',
  '▶': 'Play',
  '▶️': 'Play',
  '✅': 'CircleCheck',
  '❌': 'CircleX',
  '⏱': 'Clock',
  '⏱️': 'Clock',
  '🌐': 'Globe',
  '🔒': 'Lock',
  '🔐': 'LockKeyhole',
  '🐞': 'Bug',
  '⚡': 'Zap',
  '📊': 'BarChart3',
  '📈': 'TrendingUp',
  '🔗': 'Link',
  '💾': 'HardDrive',
  '🧩': 'Puzzle',
  '🛡': 'Shield',
  '🛡️': 'Shield',
  '☠': 'Skull',
  '☠️': 'Skull',
  '👤': 'User',
  '🧠': 'Cpu',
  '📋': 'List',
  '🚀': 'Rocket',
  '🔑': 'Key',
  '📚': 'BookOpen',
  '🔔': 'Siren',
  '🚨': 'Siren',
  '🎮': 'Gamepad2',
  '🖱': 'Monitor',
  '🖱️': 'Monitor',
  '📂': 'Folder',
  '🗺': 'Radar',
  '🗺️': 'Radar',
  '🧭': 'Radar',
  '🔌': 'Cable',
  '📡': 'Radio',
  '🌊': 'Waves',
  '🔥': 'Flame',
  '☕': 'Coffee',
  '👥': 'Users',
  '🏢': 'Building',
  '📱': 'Smartphone',
  '✉': 'Mail',
  '✉️': 'Mail',
  '⬆': 'ArrowUp',
  '⬆️': 'ArrowUp',
  '⬇': 'ArrowDown',
  '⬇️': 'ArrowDown',
  '➡': 'ArrowRight',
  '➡️': 'ArrowRight',
  '🔄': 'RefreshCw',
  '🎨': 'Palette',
  '📸': 'Monitor',
  '📖': 'BookOpen',
  '📹': 'Play',
  '👶': 'User',
  '🤔': 'Lightbulb',
  '🗄': 'Database',
  '🗄️': 'Database',
  '🛑': 'CircleX',
  '📥': 'ArrowDown',
  '👀': 'Search',
  '🔤': 'Type',
  '📍': 'Tag',
  '🚫': 'CircleX',
  '☀': 'Sun',
  '☀️': 'Sun',
  '🧊': 'Waves',
  '🧵': 'Cable',
  '📟': 'Terminal',
  '🔁': 'RefreshCw',
  '📜': 'BookOpen',
  '✍': 'FileText',
  '✍️': 'FileText',
  '🔴': 'Siren',
  '🎓': 'BookOpen',
  '✔': 'CircleCheck',
  '✔️': 'CircleCheck',
  '🎉': 'CircleCheck',
};

const VOID_TAGS = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'source', 'area', 'base', 'col', 'embed', 'param', 'track', 'wbr']);

/* ---------- 极简 HTML 解析（只服务本批已知结构） ---------- */
interface Node {
  type: 'tag' | 'text';
  name?: string;
  attrs?: Record<string, string>;
  children?: Node[];
  text?: string;
}

function parseHtml(html: string): Node[] {
  const root: Node = { type: 'tag', name: '#root', attrs: {}, children: [] };
  const stack: Node[] = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[a-zA-Z_:][\w:.-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const [all, closeName, openName, rawAttrs, text] = m;
    const top = stack[stack.length - 1];
    if (all.startsWith('<!--')) continue;
    if (closeName) {
      /* 找到最近的同名节点并出栈（容忍偶发的不配对） */
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].name === closeName.toLowerCase()) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    if (openName) {
      const name = openName.toLowerCase();
      const attrs: Record<string, string> = {};
      const attrRe = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
      let am: RegExpExecArray | null;
      while ((am = attrRe.exec(rawAttrs || '')) !== null) {
        attrs[am[1].toLowerCase()] = am[2] !== undefined ? am[2] : am[3] !== undefined ? am[3] : am[4] !== undefined ? am[4] : '';
      }
      const node: Node = { type: 'tag', name, attrs, children: [] };
      top.children!.push(node);
      if (!VOID_TAGS.has(name) && !all.endsWith('/>')) stack.push(node);
      continue;
    }
    if (text) {
      /* 实体先解码，序列化时统一 esc，避免 &amp;lt; 这类双重转义 */
      const decoded = text
        .replace(/&nbsp;/g, ' ')
        .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(parseInt(dec, 10)))
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
      if (decoded.trim() === '' && decoded.indexOf('\n') >= 0) {
        /* 纯空白：保留一个换行，便于阅读输出 */
        top.children!.push({ type: 'text', text: '\n' });
      } else {
        top.children!.push({ type: 'text', text: decoded });
      }
    }
  }
  return root.children!;
}

function hasClass(node: Node, cls: string): boolean {
  if (node.type !== 'tag') return false;
  const c = (node.attrs && node.attrs.class) || '';
  return c.split(/\s+/).indexOf(cls) >= 0;
}

function findFirst(node: Node, pred: (n: Node) => boolean): Node | null {
  if (pred(node)) return node;
  for (const ch of node.children || []) {
    const hit = findFirst(ch, pred);
    if (hit) return hit;
  }
  return null;
}

function textOf(node: Node): string {
  if (node.type === 'text') return node.text || '';
  return (node.children || []).map(textOf).join('');
}

/* ---------- 输出 ---------- */
function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const unknownEmoji = new Set<string>();
const usedIcons = new Set<string>();

function iconFor(emoji: string): string | null {
  const name = ICON_MAP[emoji];
  if (!name) {
    if (unknownEmoji.size < 60) unknownEmoji.add(emoji);
    return null;
  }
  usedIcons.add(name);
  return '<i class="cw-icon" data-lucide="' + name + '" data-lucide-size="16"></i>';
}

/* 从文本里拆掉 emoji，返回 { icons, text } —— 图标提到前面，文字原样 */
function splitEmoji(text: string): { icons: string; text: string } {
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F000}-\u{1F02F}]/gu;
  let icons = '';
  /* 先抹掉单独的变体选择符，避免拆出孤立的 ️ */
  const clean0 = text.replace(/\uFE0F/g, '');
  const clean = clean0.replace(emojiRe, (m) => {
    const icon = iconFor(m);
    if (icon) icons += icon;
    return '';
  });
  return { icons, text: clean };
}

function serialize(nodes: Node[], ctx: { inCard?: boolean } = {}): string {
  return nodes.map((n) => serializeNode(n, ctx)).join('');
}

function serializeNode(node: Node, ctx: { inCard?: boolean }): string {
  if (node.type === 'text') {
    const t = node.text || '';
    if (t.trim() === '') return t;
    const { icons, text } = splitEmoji(t);
    return icons + esc(text);
  }

  const name = node.name || '';
  const children = node.children || [];

  /* main-header 由外层处理，这里不应出现 */
  if (name === 'div' && hasClass(node, 'main-header')) return '';

  /* content-card → cw-card */
  if (name === 'div' && hasClass(node, 'content-card')) {
    const h3 = findFirst(node, (n) => n.name === 'h3');
    const rest = children.filter((c) => c !== h3);
    const headHtml = h3 ? '<h3 class="cw-card__title">' + serialize(h3.children || [], { inCard: true }) + '</h3>' : '';
    return (
      '<section class="cw-card">\n' +
      (headHtml ? '<div class="cw-card__head">' + headHtml + '</div>\n' : '') +
      '<div class="cw-card__body">\n' + serialize(rest, { inCard: true }) + '</div>\n</section>\n'
    );
  }

  /* alert → cw-callout */
  if (name === 'div' && hasClass(node, 'alert')) {
    const cls = (node.attrs && node.attrs.class) || '';
    const tone = cls.indexOf('alert-danger') >= 0 ? 'danger' : cls.indexOf('alert-warning') >= 0 ? 'warn' : cls.indexOf('alert-success') >= 0 ? 'ok' : 'info';
    const iconNode = children.find((c) => hasClass(c, 'alert-icon'));
    const bodyNodes = children.filter((c) => c !== iconNode);
    let iconHtml = '';
    if (iconNode) {
      const { icons } = splitEmoji(textOf(iconNode));
      iconHtml = icons;
    }
    /* 正文里若以 <strong> 开头，作为 callout 标题 */
    const bodyHtml = serialize(bodyNodes, ctx).trim();
    return '<div class="cw-callout cw-callout--' + tone + '">' + iconHtml + bodyHtml + '</div>\n';
  }

  /* img-container → cw-figure */
  if (name === 'div' && hasClass(node, 'img-container')) {
    const img = findFirst(node, (n) => n.name === 'img');
    const cap = children.find((c) => hasClass(c, 'img-caption'));
    const src = (img && img.attrs && img.attrs.src) || '';
    const alt = (img && img.attrs && img.attrs.alt) || '';
    const cleanSrc = src.replace(/^\.\/pptx_images\//, 'assets/img/');
    const capHtml = cap ? serialize((cap.children || []).filter((c) => c.name !== 'img'), ctx).trim() : '';
    return (
      '<figure class="cw-figure"><img class="cw-figure__img" src="' + cleanSrc + '" alt="' + alt.replace(/"/g, '&quot;') + '" loading="lazy" data-kit-lightbox>' +
      (capHtml ? '<figcaption class="cw-figure__cap">' + capHtml + '</figcaption>' : '') +
      '</figure>\n'
    );
  }

  /* code-block → cw-pre + 复制按钮 */
  if (name === 'div' && hasClass(node, 'code-block')) {
    const pre = findFirst(node, (n) => n.name === 'pre');
    const codeNode = pre ? findFirst(pre, (n) => n.name === 'code') : null;
    const stripButtons = (nodes: Node[]): Node[] =>
      nodes.filter((n) => n.name !== 'button' && !hasClass(n, 'copy-btn')).map((n) => ({ ...n, children: n.children ? stripButtons(n.children) : undefined }));
    const inner = codeNode
      ? serialize(stripButtons(codeNode.children || []), ctx)
      : pre
        ? serialize(stripButtons(pre.children || []), ctx)
        : serialize(stripButtons(children), ctx);
    return (
      '<pre class="cw-pre ce-pre"><button type="button" class="copy-btn ce-pre__copy" onclick="copyCode(this)">复制</button>' +
      '<code>' + inner.trim() + '</code></pre>\n'
    );
  }

  /* span.icon → lucide 图标 */
  if (name === 'span' && hasClass(node, 'icon')) {
    const { icons } = splitEmoji(textOf(node));
    return icons;
  }

  /* meta-tag → badge（只在 main-header 内出现，兜底也保留语义） */
  if (name === 'span' && hasClass(node, 'meta-tag')) {
    const { icons, text } = splitEmoji(textOf(node));
    return icons + '<span class="cw-badge cw-badge--accent">' + esc(text.trim()) + '</span>';
  }

  /* table → cw-table */
  if (name === 'table') {
    return '<div class="cw-table-wrap">\n<table class="cw-table">' + serialize(children, ctx) + '</table>\n</div>\n';
  }

  /* 列表 */
  if (name === 'ul') return '<ul class="cw-list-disc">' + serialize(children, ctx) + '</ul>';
  if (name === 'ol') return '<ol class="cw-list-num">' + serialize(children, ctx) + '</ol>';

  /* 行内代码 */
  if (name === 'code') return '<code class="cw-code">' + serialize(children, ctx) + '</code>';

  /* 外链（原站的返回链接）保留文字、丢弃 href，避免违反「无外链」约束 */
  if (name === 'a') {
    const href = (node.attrs && node.attrs.href) || '';
    if (/^https?:/i.test(href)) return serialize(children, ctx);
    return '<a href="' + href.replace(/"/g, '&quot;') + '">' + serialize(children, ctx) + '</a>';
  }

  /* 折叠/其它结构块：原样保留标签，text 走 emoji 处理 */
  const keepAttrs: string[] = [];
  if (node.attrs) {
    for (const k of Object.keys(node.attrs)) {
      if (k === 'class') continue;
      if (['href', 'target', 'colspan', 'rowspan', 'id', 'type', 'value'].indexOf(k) >= 0) {
        keepAttrs.push(k + '="' + node.attrs[k].replace(/"/g, '&quot;') + '"');
      }
    }
  }
  const attrStr = keepAttrs.length ? ' ' + keepAttrs.join(' ') : '';
  if (VOID_TAGS.has(name)) return '<' + name + attrStr + '>';
  return '<' + name + attrStr + '>' + serialize(children, ctx) + '</' + name + '>';
}

/* ---------- 提取每一章的原始片段 ---------- */
interface Step {
  title: string;
  metas: string[];
  bodyHtml: string;
}

function extractStepsFromTemplates(html: string): Step[] {
  const steps: Step[] = [];
  const re = /<template id="step-tmpl-(\d+)">([\s\S]*?)<\/template>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    steps.push(splitStep(m[2]));
  }
  return steps;
}

function extractStepsFromScript(html: string): Step[] {
  const js = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';
  const cut = js.indexOf('var steps');
  const head = cut > 0 ? js.slice(0, cut) : js;
  const sandbox: Record<string, unknown> = {};
  newFunction.createContext(sandbox);
  const S = newFunction.runInContext('var S={};' + head.replace(/^\s*var S = \{\};/, '') + '\nS;', sandbox) as Record<string, string>;
  const keys = Object.keys(S).map(Number).sort((a, b) => a - b);
  return keys.map((k) => splitStep(S[String(k)]));
}

function splitStep(fragment: string): Step {
  const nodes = parseHtml(fragment);
  const headerIdx = nodes.findIndex((n) => hasClass(n, 'main-header'));
  let title = '';
  const metas: string[] = [];
  let rest = nodes;
  if (headerIdx >= 0) {
    const header = nodes[headerIdx];
    const h2 = findFirst(header, (n) => n.name === 'h2');
    title = h2 ? textOf(h2).replace(/\s+/g, ' ').trim() : '';
    for (const t of (header.children || []).filter((c) => hasClass(c, 'meta'))) {
      for (const tag of (t.children || []).filter((c) => hasClass(c, 'meta-tag'))) {
        metas.push(textOf(tag).trim());
      }
    }
    rest = nodes.filter((n) => n !== header);
  }
  return { title, metas, bodyHtml: serialize(rest.filter((n) => !(n.type === 'text' && (n.text || '').trim() === ''))) };
}

/* ---------- 生成页面 ---------- */
function buildPage(slug: string, steps: Step[]): string {
  const total = steps.length;
  const chapters = steps
    .map((s, i) => {
      const id = String(i + 1).padStart(2, '0') + '-' + (slugId(slug, i));
      const badges = s.metas.map((m) => '<span class="cw-badge cw-badge--accent">' + esc(m) + '</span>').join('');
      return (
        '<section class="cw-chapter" id="' + id + '" data-title="' + esc(s.title) + '">\n' +
        '  <span class="cw-chapter__index">第 ' + (i + 1) + ' 章 / 共 ' + total + ' 章</span>\n' +
        '  <h2 class="cw-chapter__title">' + esc(s.title) + badges + '</h2>\n' +
        '  <div class="cw-chapter__body">\n' + s.bodyHtml + '  </div>\n' +
        '</section>\n'
      );
    })
    .join('\n');

  return (
    '<!doctype html>\n<html lang="zh-CN" data-theme="light">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(TITLES[slug]) + '</title>\n' +
    '<link rel="stylesheet" href="../../_shared/courseware-kit.css">\n' +
    '<link rel="stylesheet" href="assets/' + slug + '.css">\n' +
    '<script src="../../_shared/theme-boot.js"></script>\n' +
    '</head>\n<body class="cw">\n<div class="cw-page">\n\n' +
    '  <header class="cw-head">\n' +
    '    <ol class="cw-crumbs">\n' +
    '      <li class="cw-crumbs__item">恶意代码分析</li>\n' +
    '      <li class="cw-crumbs__item cw-crumbs__item--current">共 ' + total + ' 章</li>\n' +
    '    </ol>\n' +
    '    <h1 class="cw-title">' + esc(TITLES[slug]) + '</h1>\n' +
    '    <p class="cw-lead">交互式实训指导书</p>\n' +
    '  </header>\n\n' +
    '  <main class="cw-body">\n\n' + chapters + '\n  </main>\n</div>\n' +
    '<script src="../../_shared/courseware-kit.js"></script>\n' +
    '<script src="assets/' + slug + '.js"></script>\n' +
    '</body>\n</html>\n'
  );
}

const ID_HINTS: Record<string, string[]> = {
  dynamicbasic: ['goal', 'concept', 'vm-snapshot', 'process-basic', 'procmom', 'process-create', 'filesystem', 'registry', 'regshot', 'registry-result', 'fakenet', 'network', 'summary'],
  dynamicadvanced: ['goal', 'env', 'sample', 'x32dbg-start', 'asm-basics', 'login-check', 'msgbox', 'string-patch', 'credential', 'login-handler', 'bypass', 'patch-program', 'summary'],
  staticadvanced: ['goal', 'principle', 'ida-load', 'ida-analysis', 'imports', 'strings', 'winmain', 'pseudocode', 'functions', 'callgraph', 'flow', 'compare'],
  cepractice: ['goal', 'ce-basics', 'scan-concept', 'sunlight', 'cooldown', 'algorithm', 'strategies', 'itimer', 'pitfalls', 'other-slots', 'demo', 'summary'],
};

function slugId(slug: string, i: number): string {
  const hints = ID_HINTS[slug] || [];
  return hints[i] || 'part-' + (i + 1);
}

/* ---------- 主流程 ---------- */
const report: unknown[] = [];
for (const slug of SLUGS) {
  const html = fs.readFileSync(path.join(CACHE, slug, 'index.html'), 'utf8');
  const steps = slug === 'dynamicbasic' ? extractStepsFromScript(html) : extractStepsFromTemplates(html);
  report.push({ slug, steps: steps.length, titles: steps.map((s) => s.title), bodyChars: steps.reduce((n, s) => n + s.bodyHtml.length, 0) });
  if (!analyzeOnly) {
    const page = buildPage(slug, steps).replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n');
    fs.writeFileSync(path.join(OUT, slug, 'index.html'), page, 'utf8');
  }
}

console.log(JSON.stringify({ report, usedIcons: [...usedIcons].sort(), unknownEmoji: [...unknownEmoji] }, null, 2));
