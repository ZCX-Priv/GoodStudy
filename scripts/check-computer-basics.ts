#!/usr/bin/env bun
/**
 * 计算机基础分类（resources/01-computer-basics）的合规检查。
 *
 * 为什么单独一个脚本：这一分类里既有「教学长页」，也有「应用型全屏工具」，
 * 其中 3D 实验室还带三方 ESM（three r170）。check-cybersec / check-malware 的假设
 * （纯静态教学页、无第三方模块）在这里不成立，硬套会误报。
 *
 * 检查项：
 *   A 元数据：item.json 能解析；**不得有 url 字段**（远程引用一律视为未迁移）；main 指向的文件存在
 *   B 页壳：head 引 courseware-kit.css 与 theme-boot.js；body 的 class 含 cw
 *   C 章节：section.cw-chapter 必须有 id 与 data-title；id 不得重复
 *   D 色值：STRICT 页面的 css 去注释后不得出现 #hex；rgb()/rgba() 一律 WARN（旧页面的半透明叠加）
 *   E Chrome80：css 禁用特性 + js 禁用语法
 *   F emoji：STRICT 页面不得有 emoji（EMOJI_ALLOW 里登记的「纯文本/ASCII art」文件除外）
 *   G 图标：data-lucide 的名字必须已登记在 src/lib/icons.tsx 的 ICONS
 *   H 3D 实验室专项：不得有 import map、不得有裸模块名 from 'three'、必须有 .at() 垫片、模型文件在位
 *
 * 两类输出：
 *   ✗ ERROR —— 必须修，退出码 1
 *   · WARN  —— 历史欠账（早期迁移留下的 rgba/hex），只登记不拦，避免把老页面拖进本次范围
 *
 * 用法：
 *   bun scripts/check-computer-basics.ts            # 全量
 *   bun scripts/check-computer-basics.ts --quiet    # 只打印错误
 * 退出码：0 无 ERROR；1 有 ERROR
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'resources/01-computer-basics';
const ICONS_TSX = 'src/lib/icons.tsx';
const quiet = process.argv.indexOf('--quiet') >= 0;

/** 本轮严格要求的课件（本次迁移/修复覆盖到的） */
const STRICT = new Set(['hardware', 'cmdweb', 'bytecode', 'computer_components_sorting']);

/** 允许保留 emoji 的文件：终端纯文本输出与 ASCII art（属于文案/图形，不是 UI 图标） */
const EMOJI_ALLOW = new Map<string, string>([
  ['cmdweb/assets/interpreter.js', 'ASCII art 里的 © 与终端输出里的 🎉，按用户决定保留原样'],
]);

const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u20E3]/gu;

/** 排版符号：项目规范要求「箭头/三角等排版符号保留为文字」，不算 emoji */
function isTypographyGlyph(ch: string): boolean {
  const code = ch.codePointAt(0) || 0;
  return (code >= 0x2190 && code <= 0x21ff)   /* ← ↑ → ↓ ↗ ↘ 等箭头 */
    || (code >= 0x25a0 && code <= 0x25ff)     /* ■ ▶ ▾ ◀ □ 等几何形状 */
    || (code >= 0x2200 && code <= 0x22ff);    /* ∀ ⋅ √ 等数学符号 */
}
function findEmoji(text: string): string[] {
  const out: string[] = [];
  const matches = text.match(EMOJI) || [];
  for (const ch of matches) {
    if (isTypographyGlyph(ch)) continue;
    if (out.indexOf(ch) < 0) out.push(ch);
  }
  return out;
}

const CSS_BANS: Array<[RegExp, string]> = [
  [/(^|[;{\s])inset\s*:/, 'inset（Chrome 87+）'],
  [/:is\(/, ':is()（Chrome 88+）'],
  [/:where\(/, ':where()（Chrome 88+）'],
  [/:focus-visible/, ':focus-visible（Chrome 86+）'],
  [/aspect-ratio\s*:/, 'aspect-ratio（Chrome 88+）'],
  [/backdrop-filter\s*:/, 'backdrop-filter（Chrome 76+，项目禁用）'],
  [/scrollbar-width\s*:/, 'scrollbar-width（Chrome 121+）'],
  [/color-scheme\s*:/, 'color-scheme（项目禁用，靠 html[data-theme]）'],
];

const JS_BANS: Array<[RegExp, string]> = [
  [/\|\|=/, '逻辑或赋值 ||=（Chrome 85+）'],
  [/&&=/, '逻辑与赋值 &&=（Chrome 85+）'],
  [/\?\?=/, '空值赋值 ??=（Chrome 85+）'],
  [/\.at\(/, '.at()（Chrome 92+；确需时用 _shared/polyfill-at.js）'],
  [/Object\.hasOwn\(/, 'Object.hasOwn（Chrome 93+）'],
  [/\.replaceAll\(/, 'replaceAll（Chrome 85+）'],
  [/structuredClone\(/, 'structuredClone（Chrome 98+）'],
];

const errors: string[] = [];
const warns: string[] = [];
const err = (where: string, msg: string) => errors.push(where + '：' + msg);
const warn = (where: string, msg: string) => warns.push(where + '：' + msg);

/* ---------- 工具 ---------- */
const read = (p: string) => fs.readFileSync(p, 'utf8');
const stripCssComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const stripJsComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const rel = (p: string) => p.split(path.sep).join('/');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      if (name === 'node_modules' || name === '.cache') continue;
      walk(p, out);
    } else {
      out.push(p);
    }
  }
  return out;
}

function readIconWhitelist(): Set<string> {
  const src = read(ICONS_TSX);
  /* 白名单变量叫 ICON_NAMES（string[]），不是 ICONS —— 原先按 'export const ICONS' 找会返回 -1，
     slice(-1, …) 得到空串，白名单恒为空，于是每个 data-lucide 都判「不在名单里」（33 条 ERROR 全是假阳性）。
     另外它是数组，结尾是 ]; 而不是 };，一并改对。 */
  const start = src.indexOf('export const ICON_NAMES');
  if (start < 0) throw new Error(ICONS_TSX + ' 里找不到 export const ICON_NAMES');
  const end = src.indexOf('];', start);
  if (end < 0) throw new Error(ICONS_TSX + ' 里 ICON_NAMES 数组没有闭合');
  const block = src.slice(start, end)
    .split('/*').map((part) => { const close = part.indexOf('*/'); return close < 0 ? part : part.slice(close + 2); }).join('');
  const names = new Set<string>();
  const re = /\b([A-Z][A-Za-z0-9]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) names.add(m[1]);
  return names;
}
const whitelist = readIconWhitelist();

/* ---------- 主流程 ---------- */
const coursewares = fs.readdirSync(ROOT)
  .filter((name) => fs.statSync(path.join(ROOT, name)).isDirectory())
  .filter((name) => name !== '_shared');

let checkedPages = 0;
let checkedFiles = 0;

for (const slug of coursewares) {
  const dir = path.join(ROOT, slug);
  const itemPath = path.join(dir, 'item.json');
  if (!fs.existsSync(itemPath)) continue;
  checkedPages += 1;
  const strict = STRICT.has(slug);
  const where = slug;

  /* A 元数据 */
  let item: Record<string, unknown> = {};
  try {
    item = JSON.parse(read(itemPath));
  } catch (error) {
    err(where + '/item.json', '不是合法 JSON');
    continue;
  }
  if ('url' in item) err(where + '/item.json', '仍有 url 字段（远程引用 = 未迁移）');
  const main = typeof item.main === 'string' ? item.main : '';
  if (!main) {
    err(where + '/item.json', '缺少 main 字段');
    continue;
  }
  const mainPath = path.join(dir, main);
  if (!fs.existsSync(mainPath)) {
    err(where + '/item.json', 'main 指向的文件不存在：' + main);
    continue;
  }

  /* B 页壳 */
  const html = read(mainPath);
  const head = html.slice(0, html.indexOf('</head>') + 7);
  if (head.indexOf('courseware-kit.css') < 0) err(where + '/index.html', 'head 没有引 courseware-kit.css');
  if (head.indexOf('theme-boot.js') < 0) err(where + '/index.html', 'head 没有引 theme-boot.js（夜间会闪白）');
  const bodyTag = (html.match(/<body[^>]*>/) || [''])[0];
  if (!/\bclass="[^"]*\bcw\b/.test(bodyTag)) err(where + '/index.html', 'body 的 class 缺少 cw');

  /* C 章节 */
  const chapterIds: string[] = [];
  const chapterRe = /<section[^>]*class="[^"]*cw-chapter[^"]*"[^>]*>/g;
  let cm: RegExpExecArray | null;
  while ((cm = chapterRe.exec(html)) !== null) {
    const tag = cm[0];
    const id = (tag.match(/\bid="([^"]+)"/) || [])[1] || '';
    const title = (tag.match(/\bdata-title="([^"]+)"/) || [])[1] || '';
    if (!id) err(where + '/index.html', '有 cw-chapter 缺 id');
    if (!title) err(where + '/index.html', 'cw-chapter#' + (id || '?') + ' 缺 data-title');
    if (id) {
      if (chapterIds.indexOf(id) >= 0) err(where + '/index.html', 'cw-chapter id 重复：' + id);
      chapterIds.push(id);
    }
  }

  /* 逐文件检查（只扫本课件 assets 与 index.html） */
  const ownFiles = walk(dir).filter((p) => {
    const ext = path.extname(p).toLowerCase();
    return ext === '.html' || ext === '.css' || ext === '.js';
  }).filter((p) => rel(p).indexOf('marked.min.js') < 0 && rel(p).indexOf('three.module.js') < 0 && rel(p).indexOf('/vendor/') < 0);

  for (const file of ownFiles) {
    checkedFiles += 1;
    const fileRel = rel(path.relative(dir, file));
    const ext = path.extname(file).toLowerCase();
    const text = read(file);
    const where2 = where + '/' + fileRel;

    if (ext === '.css') {
      const css = stripCssComments(text);
      const hex = css.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
      if (hex.length) {
        if (strict) err(where2, '有 ' + hex.length + ' 处硬编码色值：' + hex.slice(0, 4).join(' '));
        else warn(where2, '历史欠账：' + hex.length + ' 处 hex');
      }
      /* rgb()/rgba()：早期迁移已接受用半透明叠加做层次（hover 底、细描边），
         不算硬编码色值，统一记 WARN；本轮新建/重写的硬件页必须为 0 */
      const rgb = css.match(/rgba?\(/g) || [];
      if (rgb.length) {
        if (where === 'hardware') err(where2, '新建页面不得出现 rgb()/rgba()：' + rgb.length + ' 处');
        else warn(where2, '历史欠账：' + rgb.length + ' 处 rgb()/rgba()（半透明叠加，已知例外）');
      }
      for (const [re, label] of CSS_BANS) {
        if (re.test(css)) err(where2, '出现 ' + label);
      }
    }

    if (ext === '.js') {
      /* 垫片文件自己必然包含 `.at(`，跳过 */
      const isShim = fileRel.indexOf('polyfill-at.js') >= 0;
      const js = stripJsComments(text);
      for (const [re, label] of JS_BANS) {
        if (isShim && label.indexOf('.at()') >= 0) continue;
        if (re.test(js)) {
          if (strict) err(where2, '出现 ' + label);
          else warn(where2, '历史欠账：' + label);
        }
      }
    }

    /* F emoji（箭头/三角这类排版符号不算） */
    if (strict && !EMOJI_ALLOW.has(where + '/' + fileRel)) {
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 1) {
        const found = findEmoji(lines[i]);
        if (found.length) {
          err(where2 + ':' + (i + 1), '有 emoji ' + found.join('') + '（应换 data-lucide 图标）：' + lines[i].trim().slice(0, 60));
        }
      }
    }

    /* G 图标白名单：只查静态 HTML（CSS 注释与 JS 拼串里的 data-lucide="…" 不是真图标） */
    if (ext === '.html') {
      const htmlNoComment = text.replace(/<!--[\s\S]*?-->/g, '');
      const iconRe = /data-lucide="([^"]+)"/g;
      let im: RegExpExecArray | null;
      while ((im = iconRe.exec(htmlNoComment)) !== null) {
        if (!whitelist.has(im[1])) err(where2, 'data-lucide="' + im[1] + '" 不在 src/lib/icons.tsx 的白名单里');
      }
    }
  }

  /* H 3D 实验室专项 */
  if (slug === 'hardware') {
    if (html.indexOf('type="importmap"') >= 0) err(where + '/index.html', '仍有 import map（Chrome 89+，必须删）');
    const candidates = walk(dir).filter((p) => p.endsWith('.js') && rel(p).indexOf('/', rel(p).indexOf('assets/') + 7) >= 0);
    for (const p of walk(dir)) {
      const fileRel = rel(path.relative(dir, p));
      if (!p.endsWith('.js')) continue;
      if (fileRel.indexOf('/vendor/') < 0) continue;
      const text = read(p);
      if (/from\s*['"]three['"]/.test(text)) err(where + '/' + fileRel, "有裸模块名 from 'three'（没有 import map 时会直接报错）");
    }
    const indexText = read(mainPath);
    if (indexText.indexOf('polyfill-at.js') < 0) err(where + '/index.html', 'three r170 需要 .at() 垫片，但没有引 polyfill-at.js');
    const glb = path.join(dir, 'assets', 'computer.glb');
    if (!fs.existsSync(glb)) err(where + '/assets/computer.glb', '模型文件缺失');
    else if (fs.statSync(glb).size < 1024 * 1024) err(where + '/assets/computer.glb', '模型文件异常小（' + fs.statSync(glb).size + ' B）');
    void candidates;
  }
}

/* ---------- 输出 ---------- */
const lines: string[] = [];
lines.push('# 计算机基础分类检查');
lines.push('');
lines.push('- 课件 ' + checkedPages + ' 个 / 文件 ' + checkedFiles + ' 个');
lines.push('- ERROR ' + errors.length + ' 条 / WARN ' + warns.length + ' 条');
lines.push('');
if (errors.length) {
  lines.push('## ✗ ERROR（必须修）');
  for (const e of errors) lines.push('- ' + e);
  lines.push('');
}
if (warns.length && !quiet) {
  lines.push('## · WARN（历史欠账，只登记不拦）');
  for (const w of warns) lines.push('- ' + w);
  lines.push('');
}
console.log(lines.join('\n'));
process.exit(errors.length ? 1 : 0);
