/**
 * 应用型课件的页面转换器（mdeditor / bytecode / keyboard / cmdweb）。
 *
 * 应用型课件不改布局、不改交互，只做三件事：
 *   1. 换 <head>：接 courseware-kit.css + 本课件 assets css + theme-boot.js
 *   2. <body class="cw cw-app">：拿到令牌与字体，但不套 1080px 的 .cw-page
 *   3. 把内联样式/脚本搬成 assets 文件（外链资源一并复制），脚本顺序保持原样
 *
 * 用法：
 *   bun scripts/build-app-page.ts --slug bytecode --title "HexView 文件查看器" --desc "本地查看任意文件的十六进制"
 *   bun scripts/build-app-page.ts --slug cmdweb --title "命令行模拟练习" --desc "…" --keep-css style.css,story.css
 */
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
function arg(name: string): string {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && argv[i + 1].charAt(0) !== '-' ? argv[i + 1] : '';
}
const slug = arg('slug');
const title = arg('title');
const desc = arg('desc');
const bodyExtra = arg('body-class');
const preScripts = (arg('pre-scripts') || '').split(',').map((s) => s.trim()).filter(Boolean);

if (!slug || !title) {
  console.error('用法：bun scripts/build-app-page.ts --slug <名> --title <标题> [--desc <描述>] [--keep-css a.css,b.css] [--body-class extra]');
  process.exit(1);
}

const SRC_DIR = '.cache/originals/' + slug;
const SRC = fs.existsSync(path.join(SRC_DIR, 'index.html')) ? path.join(SRC_DIR, 'index.html') : '.cache/originals/' + slug + '.html';
const OUT_DIR = 'resources/01-computer-basics/' + slug;
const ASSET_DIR = path.join(OUT_DIR, 'assets');

if (!fs.existsSync(SRC)) {
  console.error('找不到存档：' + SRC);
  process.exit(1);
}
const html = fs.readFileSync(SRC, 'utf8');
const srcDir = path.dirname(SRC);

fs.mkdirSync(ASSET_DIR, { recursive: true });

/* ---------- 收集内联样式与脚本 ---------- */
const inlineStyles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
const inlineScripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);

/* 内联样式存到分析目录，交给 restyle-css.ts */
fs.mkdirSync('.cache/analysis', { recursive: true });
if (inlineStyles.length > 0) {
  fs.writeFileSync('.cache/analysis/' + slug + '.css', inlineStyles.join('\n'), 'utf8');
}
/* 内联脚本按顺序拼成 assets/<slug>.js */
if (inlineScripts.length > 0) {
  const header = `/*
 * ${title} —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/${slug} 的原内联脚本（存档 ${SRC}）。
 * 逻辑一行未改，只搬了位置。
 */
`;
  fs.writeFileSync(path.join(ASSET_DIR, slug + '.js'), header + inlineScripts.join('\n\n'), 'utf8');
}

/* ---------- 复制外链脚本与样式 ---------- */
const srcScripts = [...html.matchAll(/<script[^>]*\ssrc=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]);
const copiedScripts: string[] = [];
for (const ref of srcScripts) {
  if (/^https?:/.test(ref)) continue;
  const from = path.join(srcDir, ref);
  if (!fs.existsSync(from)) {
    console.warn('警告：外链脚本不存在 ' + from);
    continue;
  }
  const base = path.basename(ref);
  fs.copyFileSync(from, path.join(ASSET_DIR, base));
  copiedScripts.push(base);
}

const srcStyles = [...html.matchAll(/<link[^>]*>/gi)]
  .filter((m) => /rel=["']stylesheet["']/i.test(m[0]))
  .map((m) => (m[0].match(/href=["']([^"']+)["']/i) || [, ''])[1])
  .filter(Boolean);
const copiedStyles: string[] = [];
for (const ref of srcStyles) {
  if (/^https?:/.test(ref)) continue;
  const from = path.join(srcDir, ref);
  if (!fs.existsSync(from)) {
    console.warn('警告：外链样式不存在 ' + from);
    continue;
  }
  const base = path.basename(ref);
  fs.copyFileSync(from, path.join(ASSET_DIR, base));
  copiedStyles.push(base);
}

/* ---------- 取 body 内容 ---------- */
const bodyMatch = html.match(/<body([^>]*)>([\s\S]*)<\/body>/i);
if (!bodyMatch) throw new Error('找不到 <body>');
let body = bodyMatch[2];

/* 去掉原 <script> 标签（脚本统一改到页面末尾，顺序与位置保持一致） */
body = body.replace(/<script[\s\S]*?<\/script>/gi, '');
body = body.replace(/<link[^>]*>/gi, '');

/* ---------- 样式引用 ---------- */
const styleRefs: string[] = [];
if (inlineStyles.length > 0) {
  styleRefs.push(slug + '.css');
}
if (copiedStyles.length > 0) {
  /* 外链样式已整体复制进 assets，全部接上（keep-css 仅用于预告哪些是主样式） */
  styleRefs.push(...copiedStyles);
}
if (styleRefs.length === 0) {
  console.warn('警告：没有任何样式文件，页面可能无样式');
}

/* ---------- 组装页面 ---------- */
const scriptTags = [
  ...preScripts.map((name) => '<script src="assets/' + name + '"></script>'),
  ...copiedScripts.map((name) => '<script src="assets/' + name + '"></script>'),
  ...(inlineScripts.length > 0 ? ['<script src="assets/' + slug + '.js"></script>'] : []),
];

const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}${desc ? ' · ' + desc : ''}</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
${styleRefs.map((name) => '<link rel="stylesheet" href="assets/' + name + '">').join('\n')}
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw cw-app${bodyExtra ? ' ' + bodyExtra : ''}">
${body.trim()}
<script src="../../_shared/courseware-kit.js"></script>
${scriptTags.join('\n')}
</body>
</html>
`;

fs.writeFileSync(path.join(OUT_DIR, 'index.html'), page, 'utf8');

/* ---------- 报告 ---------- */
console.log('生成 ' + path.join(OUT_DIR, 'index.html') + '（' + Buffer.byteLength(page, 'utf8') + ' 字节）');
console.log('样式：' + (styleRefs.length ? styleRefs.join(' + ') : '（无，仅 kit）'));
console.log('脚本：' + (scriptTags.length ? scriptTags.length + ' 个 → ' + [...copiedScripts, ...(inlineScripts.length ? [slug + '.js'] : [])].join(', ') : '（无）'));
console.log('内联样式块 ' + inlineStyles.length + ' / 内联脚本块 ' + inlineScripts.length + ' → .cache/analysis/' + slug + '.css');
