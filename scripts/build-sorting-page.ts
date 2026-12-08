/**
 * 把 .cache/originals/computer_components_sorting.html 改成 kit 风格的练习页。
 * 做法：保留原 body 结构与拖拽脚本（一个字不改），只换页壳与样式。
 * 用法：bun scripts/build-sorting-page.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = '.cache/originals/computer_components_sorting.html';
const ROOT = 'resources/01-computer-basics/computer_components_sorting';
const ASSETS = path.join(ROOT, 'assets');

const html = fs.readFileSync(SRC, 'utf8');
fs.mkdirSync(ASSETS, { recursive: true });

/* ---------- 1. 抽 body 与脚本 ---------- */
const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/);
if (!bodyMatch) throw new Error('没找到 body');
let body = bodyMatch[1];

const scriptMatch = html.match(/<script[^>]*>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('没找到 script');
const script = scriptMatch[1].trim();

/* 去掉 body 里的内联 script（已抽出） */
body = body.replace(/<script[\s\S]*?<\/script>/g, '');

/* ---------- 2. 标题从 h1 提到页壳 ---------- */
const h1Match = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
const title = h1Match ? h1Match[1].trim() : '计算机组成部件重建练习';
body = body.replace(/<h1[^>]*>[\s\S]*?<\/h1>/, '');

/* ---------- 3. 把系统默认按钮样式改走 kit（保留 onclick） ---------- */
body = body.replace(/<button class="control-btn([^"]*)"([^>]*)>/g, (_m, cls, rest) => {
  const extra = cls.indexOf('check') !== -1 ? ' control-btn--primary' : '';
  return '<button type="button" class="control-btn' + cls + extra + '"' + rest + '>';
});

body = body
  .split('\n')
  .map((line) => line.replace(/^\s{4}/, '    '))
  .join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

/* ---------- 4. 写出脚本与页面 ---------- */
fs.writeFileSync(
  path.join(ASSETS, 'sorting.js'),
  '/* 原 computer_components_sorting 页面的拖拽建树逻辑，原样保留 */\n' + script + '\n',
  'utf8'
);

const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title.replace(/^[^一-龥A-Za-z0-9]+/, '')} · 计算机组成部件</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/sorting.css">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">计算机组成部件</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">练习</li>
    </ol>
    <h1 class="cw-title">协作、构建与领悟——计算机系统中的整体与部分</h1>
  </header>

  <main class="cw-body">
${body}
  </main>

  <footer class="cw-foot">
    <a class="cw-pager cw-pager--prev" href="../computer_components/pages/02-four-parts.html">
      <span class="cw-pager__dir">相关章节</span>
      <span class="cw-pager__name">四大部件与冯·诺依曼</span>
    </a>
    <span class="cw-pager__index">练习</span>
    <a class="cw-pager cw-pager--next" href="../computer_components/pages/10-selfcheck.html">
      <span class="cw-pager__dir">继续</span>
      <span class="cw-pager__name">知识自测</span>
    </a>
  </footer>

</div>
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/sorting.js"></script>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, 'index.html'), page, 'utf8');

/* ---------- 5. item.json ---------- */
const item = {
  name: '组成部件重建练习',
  description: '拖拽重建整机结构',
  icon: 'Gamepad2',
  order: 4,
  main: 'index.html',
  children: [{ slug: 'practice', name: '拖拽重建整机结构', description: '25 个模块归位成层级树', entry: 'index.html' }],
};
fs.writeFileSync(path.join(ROOT, 'item.json'), JSON.stringify(item, null, 2) + '\n', 'utf8');

console.log('sorting: 页面 ' + page.length + ' 字符，脚本 ' + script.length + ' 字符，标题：' + title);
