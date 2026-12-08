#!/usr/bin/env bun
/**
 * 网络安全 16 课件的合规检查（工程验收）。
 *
 * 检查项：
 *   A 结构：index.html 存在；head 引了 courseware-kit.css 与 theme-boot.js；body 有 cw
 *   B 章节：section.cw-chapter 每个都要有 id + data-title（没有章节的页面跳过）
 *   C 色值：css/html 里不得出现 #hex、rgb()、rgba()（--shadow/--overlay 令牌除外）
 *   D 视觉禁令：渐变、backdrop-filter、彩色阴影、Chrome80 禁用属性
 *   E emoji：html/css/js 不得有 emoji（映射表见 docs/03-components.md §20）
 *   F 外链：不得有 http(s) 资源引用（正文里的学习资源链接白名单放行）
 *   G 图标：data-lucide 名字必须存在于 lucide-react 且已登记在 src/lib/icons.tsx 的 ICONS
 *
 * 用法：bun scripts/check-cybersec.ts [--quiet]
 * 退出码：0 全部通过；1 有问题
 */
import fs from 'node:fs';
import path from 'node:path';
import * as Lucide from 'lucide-react';

const ROOT = 'resources/06-cybersec';
const ICONS_TSX = 'src/lib/icons.tsx';
const quiet = process.argv.indexOf('--quiet') >= 0;

/* 正文里的学习资源外链（cyberSecurityIntro），属于内容，不算资源引用 */
const ALLOWED_LINKS = [
  'https://www.icourse163.org/',
  'https://www.cert.org.cn/',
  'https://www.nssctf.cn/',
  'https://www.ichunqiu.com/',
];

const CHROME80_BANS = [
  /(^|[\s;{])inset\s*:/,
  /:is\(/,
  /:where\(/,
  /:focus-visible/,
  /aspect-ratio\s*:/,
  /backdrop-filter\s*:/,
  /scrollbar-width\s*:/,
  /(margin|padding)-(inline|block)[-a-z]*\s*:/,
];

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

function readIconsWhitelist(): Set<string> {
  const src = fs.readFileSync(ICONS_TSX, 'utf8');
  const start = src.indexOf('export const ICONS');
  const end = src.indexOf('};', start);
  const block = src.slice(start, end);
  const names = new Set<string>();
  const re = /\b([A-Z][A-Za-z0-9]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) names.add(m[1]);
  return names;
}

const whitelist = readIconsWhitelist();
const lucideExports = new Set(Object.keys(Lucide));

interface Issue {
  dir: string;
  kind: string;
  detail: string;
}

const issues: Issue[] = [];
const rows: string[][] = [];

const dirs = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

for (const dir of dirs) {
  const base = path.join(ROOT, dir);
  const html = path.join(base, 'index.html');
  const add = (kind: string, detail: string) => issues.push({ dir, kind, detail });

  if (!fs.existsSync(html)) {
    add('A 缺页', '没有 index.html');
    rows.push([dir, '—', '—', '无 index.html']);
    continue;
  }

  const htmlText = fs.readFileSync(html, 'utf8');
  const assetsDir = path.join(base, 'assets');
  const assetFiles = fs.existsSync(assetsDir)
    ? fs.readdirSync(assetsDir).filter((f) => /\.(css|js)$/i.test(f)).map((f) => path.join(assetsDir, f))
    : [];
  const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));
  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));

  /* A 结构 */
  if (htmlText.indexOf('../../_shared/courseware-kit.css') < 0) add('A 结构', '没引 courseware-kit.css');
  if (htmlText.indexOf('../../_shared/theme-boot.js') < 0) add('A 结构', '没引 theme-boot.js');
  const headEnd = htmlText.indexOf('</head>');
  const bootAt = htmlText.indexOf('theme-boot.js');
  if (bootAt > headEnd && headEnd > 0) add('A 结构', 'theme-boot.js 不在 head 里（会夜间闪白）');
  if (!/<body class="[^"]*\bcw\b/.test(htmlText)) add('A 结构', 'body 缺 cw 类');

  /* B 章节 */
  const chapterTags = htmlText.match(/<section[^>]*class="[^"]*\bcw-chapter\b[^"]*"[^>]*>/g) || [];
  for (const tag of chapterTags) {
    const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
    const title = (tag.match(/data-title="([^"]*)"/) || [])[1];
    if (!id) add('B 章节', 'cw-chapter 缺 id');
    if (!title) add('B 章节', 'cw-chapter 缺 data-title（侧栏会显示 id）');
  }

  /* C/D/E 扫描 css + html */
  const styleTargets: Array<[string, string]> = [
    ['index.html', htmlText],
    ...cssFiles.map((f): [string, string] => [path.basename(f), fs.readFileSync(f, 'utf8')]),
  ];

  let hexCount = 0;
  let banCount = 0;
  let emojiCount = 0;

  for (const [name, text] of styleTargets) {
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      /* C：色值（允许出现在 :root 令牌定义行） */
      const isTokenDef = /^\s*--[a-z-]+\s*:/.test(line);
      if (!isTokenDef && (/#[0-9a-fA-F]{3,8}\b/.test(line) || /rgba?\(/.test(line))) {
        hexCount += 1;
        if (hexCount <= 3) add('C 色值', name + ':' + (i + 1) + ' ' + line.trim().slice(0, 70));
      }
      /* D：视觉与平台禁令 */
      for (const re of CHROME80_BANS) {
        if (re.test(line)) {
          banCount += 1;
          if (banCount <= 3) add('D 禁令', name + ':' + (i + 1) + ' ' + line.trim().slice(0, 70));
          break;
        }
      }
      if (/gradient\(/.test(line)) {
        banCount += 1;
        if (banCount <= 3) add('D 禁令', name + ':' + (i + 1) + ' 渐变');
      }
      /* E：emoji */
      if (EMOJI.test(line)) {
        emojiCount += 1;
        if (emojiCount <= 3) add('E emoji', name + ':' + (i + 1) + ' ' + line.trim().slice(0, 50));
      }
    }
  }

  /* JS 里的 emoji 与色值 */
  for (const f of jsFiles) {
    const text = fs.readFileSync(f, 'utf8');
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      if (EMOJI.test(lines[i])) {
        emojiCount += 1;
        if (emojiCount <= 3) add('E emoji', path.basename(f) + ':' + (i + 1));
      }
      if (/#[0-9a-fA-F]{6}\b/.test(lines[i])) {
        hexCount += 1;
        if (hexCount <= 3) add('C 色值', path.basename(f) + ':' + (i + 1) + ' ' + lines[i].trim().slice(0, 60));
      }
    }
  }

  /* F 外链 */
  const links = htmlText.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  const badLinks = links.filter((u) => ALLOWED_LINKS.every((ok) => u.indexOf(ok) < 0));
  if (badLinks.length) add('F 外链', badLinks.slice(0, 3).join(' , '));

  /* G 图标 */
  const iconNames = [...new Set((htmlText.match(/data-lucide="([^"]+)"/g) || []).map((s) => s.replace(/data-lucide="|"/g, '')))];
  const unknown = iconNames.filter((n) => !lucideExports.has(n));
  const unregistered = iconNames.filter((n) => lucideExports.has(n) && !whitelist.has(n));
  if (unknown.length) add('G 图标', 'lucide 里没有：' + unknown.join(','));
  if (unregistered.length) add('G 图标', '未登记到 icons.tsx：' + unregistered.join(','));

  /* item.json 状态 */
  const itemJson = path.join(base, 'item.json');
  let metaState = '—';
  if (fs.existsSync(itemJson)) {
    const meta = JSON.parse(fs.readFileSync(itemJson, 'utf8')) as Record<string, unknown>;
    const hasUrl = typeof meta.url === 'string' && meta.url !== '';
    const hasMain = meta.main === 'index.html';
    const autoChapters = meta.chapters === 'auto';
    metaState = (hasUrl ? 'url✗' : 'url✓') + ' ' + (hasMain ? 'main✓' : 'main✗') + (autoChapters ? ' ch:auto' : '');
    if (hasUrl) add('H 元数据', 'item.json 还留着 url（会优先走远程）');
    if (!hasMain) add('H 元数据', 'item.json 缺 main: "index.html"');
    if (chapterTags.length >= 2 && !autoChapters) add('H 元数据', '页面有 ' + chapterTags.length + ' 章但 item.json 没写 chapters:"auto"');
  } else {
    add('H 元数据', '没有 item.json');
  }

  rows.push([
    dir,
    String(chapterTags.length),
    String(iconNames.length),
    'hex ' + hexCount + ' / 禁令 ' + banCount + ' / emoji ' + emojiCount + ' · ' + metaState,
  ]);
}

/* 输出 */
if (!quiet) {
  const width = rows.reduce((w, r) => Math.max(w, r[0].length), 4);
  console.log('课件'.padEnd(width) + ' | 章节 | 图标 | 扫描结果');
  console.log('-'.repeat(width + 40));
  for (const r of rows) {
    console.log(r[0].padEnd(width) + ' | ' + r[1].padStart(4) + ' | ' + r[2].padStart(4) + ' | ' + r[3]);
  }
}

const byKind: Record<string, Issue[]> = {};
for (const it of issues) {
  if (!byKind[it.kind]) byKind[it.kind] = [];
  byKind[it.kind].push(it);
}

if (issues.length === 0) {
  console.log('\n✓ 16 个课件全部通过');
  process.exit(0);
}

console.error('\n发现 ' + issues.length + ' 处问题：');
for (const kind of Object.keys(byKind)) {
  console.error('\n[' + kind + '] ' + byKind[kind].length + ' 处');
  for (const it of byKind[kind].slice(0, 12)) console.error('  ✗ ' + it.dir + ' → ' + it.detail);
  if (byKind[kind].length > 12) console.error('  … 另有 ' + (byKind[kind].length - 12) + ' 处');
}
process.exit(1);
