#!/usr/bin/env node
/**
 * scripts/check-chrome60.mjs
 *
 * 静态把关：扫描 JS / CSS / HTML 里 Chrome 60 解析不了或渲染不了的写法。
 *
 * 为什么必须有这个脚本：
 *   现有的 downgrade-cyberchef-chrome80.mjs 只认 5 类 breaker（??= ||= &&= #private static {}），
 *   完全不认识 `?.` 与 `??` —— 那两种语法在 Chrome 80 是原生支持、在 Chrome 60 是解析期错误。
 *   只改 target 不加检查，脚本会打印「命中 0 处 ✔」而产物在 Chrome 60 上照样炸。
 *
 * 为什么用状态机而不是正则：
 *   `?.` `??` `catch {` 在字符串、注释、正则字面量、模板里到处都是（CSS 色值、正则源码、错误文案）。
 *   裸正则会把它们全算成语法错误，结果要么满屏噪音、要么被迫放宽到检查不出来。
 *   这里逐字符走一遍，跳过注释/字符串/模板（含 ${} 插值）/正则，只在代码主体里判定。
 *
 * 分级：
 *   ✖ fatal       解析期就死，白屏。必须 0 命中。
 *   ✖ css-harmful 声明被丢弃导致样式/布局出问题。必须 0 命中（渐进增强后消失）。
 *   · css-benign  被忽略但无害（平滑滚动变瞬时、滚动条样式丢失等）。只统计不拦。
 *
 * 用法：
 *   node scripts/check-chrome60.mjs                  # 扫 resources/ 与 dist/
 *   node scripts/check-chrome60.mjs --only=js        # 只扫 JS（js / css / html）
 *   node scripts/check-chrome60.mjs --root=resources # 指定根目录
 *   node scripts/check-chrome60.mjs --verbose        # 列出全部命中，不只前几条
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CWD = process.cwd();
const ARG = process.argv.slice(2);
const ONLY = (ARG.find((a) => a.startsWith('--only=')) || '').split('=')[1] || '';
const ROOT_ARG = (ARG.find((a) => a.startsWith('--root=')) || '').split('=')[1] || '';
const VERBOSE = ARG.includes('--verbose');

/* ----------------------------------------------------------------------------
 * JS 状态机扫描
 * -------------------------------------------------------------------------- */

/** 只在代码主体里命中的语法；返回 [{kind, offset}] */
function scanJs(code) {
  const hits = [];
  const n = code.length;
  let i = 0;
  let prevChar = '';
  let prevWord = '';
  let braceDepth = 0;
  /** 正在扫描的类体（braceDepth 栈）：只在类体**顶层**判定 class 字段 */
  const classDepths = [];
  /** 是否处于类体顶层的「成员起始位置」——只有这里出现的 ident = 才是字段 */
  let memberStart = false;
  let pendingFieldName = null;
  let pendingClassAt = -1;

  const hit = (kind, at) => hits.push({ kind, offset: at });

  const regexAllowed = () => {
    if (!prevChar) return true;
    if ('([{,;:=!&|?+-*%^~<>}'.indexOf(prevChar) !== -1) return true;
    return /^(return|typeof|case|in|of|delete|void|instanceof|new|do|else|yield|await|throw)$/.test(prevWord);
  };

  const skipString = (quote) => {
    i += 1;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === quote) { i += 1; return; }
      i += 1;
    }
  };

  /** 正则字面量：顺带检查 Unicode 属性转义 \p{…} / \P{…}（Chrome 64） */
  const skipRegex = () => {
    const start = i;
    i += 1;
    let inClass = false;
    while (i < n) {
      const c = code[i];
      if (c === '\\') {
        const nxt = code[i + 1];
        if ((nxt === 'p' || nxt === 'P') && code[i + 2] === '{') hit('unicode-prop-escape(\\p{})', i);
        i += 2;
        continue;
      }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) { i += 1; break; }
      else if (c === '\n') break;
      i += 1;
    }
    while (i < n && /[a-z]/.test(code[i])) i += 1;
    void start;
  };

  /** 解析一个数字字面量并检查是不是 BigInt（数字后紧跟 n，Chrome 67） */
  const readNumber = () => {
    const start = i;
    if (code[i] === '0' && /[xXbBoO]/.test(code[i + 1] || '')) {
      i += 2;
      while (i < n && /[0-9a-fA-F_]/.test(code[i])) i += 1;
    } else {
      while (i < n && /[0-9_]/.test(code[i])) i += 1;
      if (code[i] === '.') {
        i += 1;
        while (i < n && /[0-9_]/.test(code[i])) i += 1;
      }
      if (/[eE]/.test(code[i] || '') && /[0-9+-]/.test(code[i + 1] || '')) {
        i += 2;
        while (i < n && /[0-9_]/.test(code[i])) i += 1;
      }
    }
    if (code[i] === 'n' && !/[A-Za-z0-9_$]/.test(code[i + 1] || '')) {
      hit('bigint-literal', start);
      i += 1;
    }
  };

  /** 跳到下一个非空白字符但不消费 */
  const peekWord = (from) => {
    let j = from;
    while (j < n && /\s/.test(code[j])) j += 1;
    let k = j;
    while (k < n && /[A-Za-z0-9_$]/.test(code[k])) k += 1;
    return { at: j, word: code.slice(j, k) };
  };

  function scanCode(inTemplate) {
    let tplDepth = 0;
    while (i < n) {
      const ch = code[i];
      const nx = code[i + 1];

      if (ch === '/' && nx === '/') {
        i += 2;
        while (i < n && code[i] !== '\n') i += 1;
        continue;
      }
      if (ch === '/' && nx === '*') {
        i += 2;
        while (i < n && !(code[i] === '*' && code[i + 1] === '/')) i += 1;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        skipString(ch);
        prevChar = ch;
        prevWord = '';
        continue;
      }
      if (ch === '`') {
        scanTemplate();
        prevChar = '`';
        prevWord = '';
        continue;
      }
      if (ch === '/') {
        if (regexAllowed()) skipRegex();
        else i += 1;
        prevChar = '/';
        prevWord = '';
        continue;
      }

      if (inTemplate) {
        if (ch === '{') tplDepth += 1;
        else if (ch === '}') {
          if (tplDepth === 0) { i += 1; return; }
          tplDepth -= 1;
        }
      }

      /* ---- 可选链 ?. （排除 a ? .5 : b 这种三元里的数字） ---- */
      if (ch === '?' && nx === '.' && !/[0-9]/.test(code[i + 2] || '')) {
        hit('optional-chain(?.)', i);
        i += 2;
        prevChar = '.';
        prevWord = '';
        continue;
      }
      /* ---- 空值合并 ?? 与逻辑赋值 ??= ---- */
      if (ch === '?' && nx === '?') {
        if (code[i + 2] === '=') { hit('logical-assign(??=)', i); i += 3; }
        else { hit('nullish(??)', i); i += 2; }
        prevChar = '=';
        prevWord = '';
        continue;
      }
      if (ch === '|' && nx === '|' && code[i + 2] === '=') {
        hit('logical-assign(||=)', i);
        i += 3;
        prevChar = '=';
        prevWord = '';
        continue;
      }
      if (ch === '&' && nx === '&' && code[i + 2] === '=') {
        hit('logical-assign(&&=)', i);
        i += 3;
        prevChar = '=';
        prevWord = '';
        continue;
      }
      /* ---- 私有字段 #x ---- */
      if (ch === '#' && /[A-Za-z_$]/.test(code[i + 1] || '')) {
        hit('private-field(#x)', i);
        i += 1;
        prevChar = '#';
        prevWord = '';
        continue;
      }
      /* ---- 花括号深度（类体判定用） ---- */
      if (ch === '{') {
        braceDepth += 1;
        if (pendingClassAt >= 0 && braceDepth === pendingClassAt + 1) {
          classDepths.push(braceDepth);
          pendingClassAt = -1;
          memberStart = true;
          pendingFieldName = null;
        }
        i += 1;
        prevChar = '{';
        prevWord = '';
        continue;
      }
      if (ch === '}') {
        if (classDepths.length && braceDepth === classDepths[classDepths.length - 1]) {
          classDepths.pop();
          memberStart = true;
          pendingFieldName = null;
        }
        braceDepth -= 1;
        i += 1;
        prevChar = '}';
        prevWord = '';
        continue;
      }
      /* ---- 类体顶层：成员分隔（;）、方法括号（()）、字段赋值（=） ----
         方法体内的 `tmp = m[1]` 不能算字段 —— 靠 atClassTop（括号深度回到类体顶层）排除。 */
      if (ch === ';' || ch === '=' || ch === '(') {
        const atClassTop = classDepths.length > 0 && braceDepth === classDepths[classDepths.length - 1];
        if (ch === ';') {
          if (atClassTop) { memberStart = true; pendingFieldName = null; }
        } else if (ch === '(') {
          if (atClassTop) pendingFieldName = null;
        } else if (
          atClassTop &&
          pendingFieldName &&
          code[i + 1] !== '=' &&
          code[i + 1] !== '>' &&
          '+*/%&|^!<>-'.indexOf(prevChar) === -1
        ) {
          hit('class-field', i);
          pendingFieldName = null;
        }
        i += 1;
        prevChar = ch;
        prevWord = '';
        continue;
      }
      /* ---- 数字（顺带查 BigInt） ---- */
      if (/[0-9]/.test(ch)) {
        readNumber();
        prevChar = '0';
        prevWord = '';
        continue;
      }
      /* ---- 标识符与关键字 ---- */
      if (/[A-Za-z_$]/.test(ch)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_$]/.test(code[j])) j += 1;
        const word = code.slice(i, j);
        const afterDot = prevChar === '.';

        if (!afterDot) {
          /* `class` 也可能是对象属性名（压缩产物里 `{class:"x"}` 很常见）。
             只有后接 `{`、标识符或 extends 才是类关键字；否则会把后面第一个块当成类体，
             把块里的 `const layerId = ...` 误判成 class field（tcpip.js 就被误报了 2 处）。 */
          if (word === 'class') {
            const classNext = peekWord(j);
            const classNextChar = code[classNext.at];
            if (classNextChar === '{' || /[A-Za-z_$]/.test(classNextChar || '')) pendingClassAt = braceDepth;
          }
          /* static {} 初始化块 */
          if (word === 'static') {
            const next = peekWord(j);
            if (code[next.at] === '{') hit('static-block(static {})', i);
          }
          /* catch { } 无绑定（Chrome 66）。判据必须是后接 `{`：
             `catch:` 是对象属性名（jQuery Deferred 的 .catch 就长这样），不是可选绑定。 */
          if (word === 'catch' && code[peekWord(j).at] === '{') hit('optional-catch-binding(catch {})', i);
          /* for await（Chrome 63） */
          if (word === 'for') {
            const next = peekWord(j);
            if (next.word === 'await') hit('for-await', i);
          }
          /* async function* / async *method（Chrome 63） */
          if (word === 'async') {
            const next = peekWord(j);
            if (next.word === 'function') {
              const after = peekWord(next.at + 'function'.length);
              if (code[after.at] === '*') hit('async-generator', i);
            } else if (code[next.at] === '*') {
              hit('async-generator', i);
            }
          }
          /* import( / import.meta（Chrome 63 / 64） */
          if (word === 'import') {
            const next = peekWord(j);
            if (code[next.at] === '(') hit('dynamic-import()', i);
            if (code[next.at] === '.' && peekWord(next.at + 1).word === 'meta') hit('import.meta', i);
          }
        }

        /* 类体顶层：记住成员名，等下一个 = 或 ( 决定它是字段还是方法 */
        if (!afterDot && memberStart && classDepths.length && braceDepth === classDepths[classDepths.length - 1]) {
          if (word !== 'static' && word !== 'get' && word !== 'set' && word !== 'async') {
            pendingFieldName = word;
            memberStart = false;
          }
        }

        i = j;
        prevChar = code[j - 1];
        prevWord = word;
        continue;
      }
      if (/\s/.test(ch)) { i += 1; continue; }
      prevChar = ch;
      prevWord = '';
      i += 1;
    }
  }

  function scanTemplate() {
    i += 1;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i += 1; return; }
      if (c === '$' && code[i + 1] === '{') {
        i += 2;
        scanCode(true);
        prevChar = '';
        prevWord = '';
        continue;
      }
      i += 1;
    }
  }

  scanCode(false);
  return hits;
}

/* ----------------------------------------------------------------------------
 * CSS 扫描
 * -------------------------------------------------------------------------- */

/** 去掉注释但保留索引（注释内容换成等长空格） */
function stripCssComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, (s) => s.replace(/[^\n]/g, ' '));
}

/** 把 CSS 切成规则块：[{ selector, body, offset }]，@media 等嵌套块也会展开 */
function splitCssBlocks(code) {
  const blocks = [];
  const n = code.length;
  let i = 0;
  let segStart = 0;
  let depth = 0;
  let bodyStart = -1;
  let selector = '';

  while (i < n) {
    const ch = code[i];
    if (ch === '{') {
      if (depth === 0) { selector = code.slice(segStart, i).trim(); bodyStart = i + 1; }
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        blocks.push({ selector, body: code.slice(bodyStart, i), offset: bodyStart });
        segStart = i + 1;
      }
    } else if (ch === ';' && depth === 0) {
      segStart = i + 1;
    }
    i += 1;
  }
  return blocks;
}

function parseDecls(body) {
  const out = [];
  let buf = '';
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    if (ch === ';' && depth === 0) {
      out.push({ text: buf, offset: start });
      buf = '';
      start = i + 1;
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) out.push({ text: buf, offset: start });
  return out
    .map((d) => {
      const idx = d.text.indexOf(':');
      if (idx < 0) return null;
      return { prop: d.text.slice(0, idx).trim().toLowerCase(), value: d.text.slice(idx + 1).trim(), offset: d.offset };
    })
    .filter(Boolean);
}

const CSS_PROBES = {
  /* 老写法在前、新写法在后就能消失的（渐进增强目标） */
  'min()/max()/clamp()（79）': /\b(clamp|min|max)\s*\(/,
  '逻辑属性（87）': /^(margin|padding|inset|border)-(inline|block)(-|$)/,
};

const CSS_BENIGN = {
  'scroll-behavior（61）': /scroll-behavior/,
  'scrollbar-width/color（121）': /scrollbar-(width|color)/,
  'color-scheme（81）': /color-scheme/,
  'accent-color（93）': /accent-color/,
  'text-wrap / overflow-wrap:anywhere（80+）': /(text-wrap|overflow-wrap\s*:\s*anywhere)/,
  'backdrop-filter（76）': /backdrop-filter/,
  ':has()（105）': /:has\(/,
  'display:contents（65）': /display\s*:\s*contents/,
  'env()（69）': /env\(/,
  ':is()/:where()（88）': /:(is|where)\s*\(/,
  ':focus-visible（86）': /:focus-visible/,
  'aspect-ratio（88）': /aspect-ratio/,
  'appearance 无前缀（84）': /(^|[;\s])appearance\s*:/,
  'mask-image 无前缀（120）': /(^|[;\s])mask-image\s*:/,
};

function scanCss(rawCode) {
  const code = stripCssComments(rawCode);
  const blocks = splitCssBlocks(code);
  const harmful = [];
  const benign = [];

  for (const block of blocks) {
    const decls = parseDecls(block.body);
    const props = decls.map((d) => d.prop);
    const isGrid = /\bdisplay\s*:\s*(inline-)?grid\b/.test(block.body);
    const isFlex = /\bdisplay\s*:\s*(inline-)?flex\b/.test(block.body);

    /* ---- grid 的 gap 简写（Chrome 66）—— 有同值 grid-gap 就算已处理 ---- */
    const gapDecls = decls.filter((d) => d.prop === 'gap');
    const gridGapDecls = decls.filter((d) => d.prop === 'grid-gap');
    for (const g of gapDecls) {
      if (gridGapDecls.some((x) => x.value.replace(/\s+/g, ' ') === g.value.replace(/\s+/g, ' '))) continue;
      if (isGrid) harmful.push({ kind: 'grid-gap 简写（66）', offset: block.offset + g.offset });
      else if (isFlex && !/^0(\s|$)/.test(g.value.trim())) {
        harmful.push({ kind: 'flex-gap（84）', offset: block.offset + g.offset });
      }
    }

    /* ---- clamp/min/max：同属性若已有不带函数的声明，视为已渐进增强 ---- */
    for (const d of decls) {
      if (!CSS_PROBES['min()/max()/clamp()（79）'].test(d.value)) continue;
      const hasFallback = decls.some((o) => o !== d && o.prop === d.prop && !/\b(clamp|min|max)\s*\(/.test(o.value));
      if (!hasFallback) harmful.push({ kind: 'min()/max()/clamp()（79）', offset: block.offset + d.offset });
    }

    /* ---- 逻辑属性：补过物理属性就算已处理 ---- */
    for (const d of decls) {
      if (!CSS_PROBES['逻辑属性（87）'].test(d.prop)) continue;
      const axis = d.prop.endsWith('inline') || d.prop.indexOf('-inline') !== -1 ? ['left', 'right'] : ['top', 'bottom'];
      const base = d.prop.split('-')[0];
      const hasFallback = axis.some((side) => props.indexOf(base + '-' + side) !== -1);
      if (!hasFallback) harmful.push({ kind: '逻辑属性（87）', offset: block.offset + d.offset });
    }

    /* ---- 无害项：只出现在声明里才算 ---- */
    for (const d of decls) {
      for (const [label, re] of Object.entries(CSS_BENIGN)) {
        if (re.test(d.prop + ':' + d.value)) benign.push({ kind: label, offset: block.offset + d.offset });
      }
    }
    /* 选择器级的无害项 */
    for (const [label, re] of Object.entries(CSS_BENIGN)) {
      if (re.test(block.selector)) benign.push({ kind: label, offset: block.offset });
    }
  }

  return { harmful, benign };
}

/* ----------------------------------------------------------------------------
 * HTML 扫描
 * -------------------------------------------------------------------------- */

function scanHtml(code, file) {
  const fatal = [];
  const benign = [];
  /* 注释里的标签是说明文字、不是真标签（改兼容时常在注释里引用原写法）。
     换成等长空白后再扫，offset 与行号都不变。 */
  const clean = code.replace(/<!--[\s\S]*?-->/g, (s) => s.replace(/[^\n]/g, ' '));
  const isDistIndex = /dist[\\/]index\.html$/i.test(file);
  const hasNoModule = /<script[^>]*\bnomodule\b/i.test(clean);

  const re = /<script\b[^>]*>/gi;
  let m;
  while ((m = re.exec(clean)) !== null) {
    const tag = m[0];
    if (/\btype\s*=\s*["']module["']/i.test(tag)) {
      /* dist/index.html 的 module 标签是允许的，前提是同一页有 nomodule 兜底 */
      if (!isDistIndex || !hasNoModule) fatal.push({ kind: 'type="module" 脚本', offset: m.index });
    }
    if (/\bsrc\s*=\s*["'][^"']*\.mjs["']/i.test(tag)) fatal.push({ kind: '.mjs 脚本', offset: m.index });
  }
  if (/<link[^>]*\bmodulepreload\b/i.test(clean)) benign.push({ kind: 'modulepreload（66）', offset: 0 });
  return { fatal, benign };
}

/* ----------------------------------------------------------------------------
 * 内联 Worker（CyberChef 的 5 段 Worker 源码藏在 main.js 的字符串里）
 * -------------------------------------------------------------------------- */

const WORKER_RE = /see ([A-Za-z]+)\.js\.LICENSE\.txt \*\//g;

function extractInlineWorkers(code) {
  const out = [];
  let m;
  while ((m = WORKER_RE.exec(code)) !== null) {
    if (m[1] === 'main') continue;
    let start = m.index;
    while (start > 0 && code[start] !== '"' && code[start] !== "'") start -= 1;
    if (start <= 0) continue;
    const quote = code[start];
    let end = start + 1;
    while (end < code.length) {
      if (code[end] === '\\') { end += 2; continue; }
      if (code[end] === quote) break;
      end += 1;
    }
    const literal = code.slice(start, end + 1);
    try {
      const source = Function('"use strict";return (' + literal + ');')();
      out.push({ name: m[1], source, offset: start });
    } catch {
      out.push({ name: m[1], source: null, offset: start });
    }
  }
  return out;
}

/* ----------------------------------------------------------------------------
 * 主流程
 * -------------------------------------------------------------------------- */

const SKIP_DIRS = new Set(['node_modules', '.git', '.cache', '.moss', 'analysis']);

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function makeLineOf(code) {
  const starts = [0];
  for (let i = 0; i < code.length; i += 1) if (code[i] === '\n') starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/**
 * dist/assets/<name>.js（不含 .legacy.js）是**现代产物**（vite target chrome80）。
 * 它里面出现 `?.` / `??` / `catch {}` 是正确的 —— 那是现代浏览器要执行的代码。
 * Chrome 60 拿到的是同名 `.legacy.js`，那份必须 0 命中（由 build-chrome60-legacy.mjs 构建时断言）。
 * 不排除它，扫描器会对着一份「本就该现代」的产物永远报红，把人逼到去降级现代代码 ——
 * 那正是用户明确反对的「降级太多」。
 */
function isModernDistBundle(file) {
  return /[\\/]dist[\\/]assets[\\/][^\\/]+\.js$/i.test(file) && !/\.legacy\.js$/i.test(file);
}

function main() {
  const roots = ROOT_ARG ? [path.resolve(CWD, ROOT_ARG)] : [path.join(CWD, 'resources'), path.join(CWD, 'dist')];
  const files = [];
  for (const root of roots) walk(root, files);

  const allJs = files.filter((f) => /\.(js|mjs)$/i.test(f));
  const modernCount = allJs.filter(isModernDistBundle).length;
  const jsFiles = allJs.filter((f) => !isModernDistBundle(f));
  const cssFiles = files.filter((f) => /\.css$/i.test(f));
  const htmlFiles = files.filter((f) => /\.html?$/i.test(f));

  const fatal = [];
  const harmful = [];
  const benign = [];

  const push = (bucket, file, item, code) => {
    const line = code ? makeLineOf(code)(item.offset) : 0;
    bucket.push({ file: path.relative(CWD, file), line, kind: item.kind });
  };

  if (!ONLY || ONLY === 'js') {
    for (const file of jsFiles) {
      const code = fs.readFileSync(file, 'utf8');
      for (const h of scanJs(code)) push(fatal, file, h, code);
      /* 内联 Worker：字符串里的源码在 new Blob() 时同样受 Chrome 60 语法限制 */
      if (path.basename(file) === 'main.js') {
        for (const w of extractInlineWorkers(code)) {
          if (!w.source) continue;
          for (const h of scanJs(w.source)) {
            fatal.push({
              file: path.relative(CWD, file),
              line: 0,
              kind: 'inline:' + w.name + ' → ' + h.kind,
            });
          }
        }
      }
    }
  }

  if (!ONLY || ONLY === 'css') {
    for (const file of cssFiles) {
      const code = fs.readFileSync(file, 'utf8');
      const res = scanCss(code);
      const lineOf = makeLineOf(code);
      for (const h of res.harmful) harmful.push({ file: path.relative(CWD, file), line: lineOf(h.offset), kind: h.kind });
      for (const h of res.benign) benign.push({ file: path.relative(CWD, file), line: lineOf(h.offset), kind: h.kind });
    }
  }

  if (!ONLY || ONLY === 'html') {
    for (const file of htmlFiles) {
      const code = fs.readFileSync(file, 'utf8');
      const res = scanHtml(code, file);
      const lineOf = makeLineOf(code);
      for (const h of res.fatal) fatal.push({ file: path.relative(CWD, file), line: lineOf(h.offset), kind: h.kind });
      for (const h of res.benign) benign.push({ file: path.relative(CWD, file), line: lineOf(h.offset), kind: h.kind });
    }
  }

  /* ---------- 输出 ---------- */
  const group = (rows) => {
    const map = new Map();
    for (const r of rows) {
      if (!map.has(r.file)) map.set(r.file, new Map());
      const byKind = map.get(r.file);
      if (!byKind.has(r.kind)) byKind.set(r.kind, []);
      byKind.get(r.kind).push(r.line);
    }
    return map;
  };

  const print = (title, rows, limitPerFile) => {
    console.log('');
    console.log(title + '：' + rows.length + ' 处');
    if (!rows.length) return;
    console.log('-'.repeat(96));
    const map = group(rows);
    let shown = 0;
    for (const [file, byKind] of map) {
      if (!VERBOSE && shown >= 40) {
        console.log('  … 其余 ' + (map.size - shown) + ' 个文件省略（--verbose 看全部）');
        break;
      }
      shown += 1;
      console.log('  ' + file);
      for (const [kind, lines] of byKind) {
        const uniq = Array.from(new Set(lines)).sort((a, b) => a - b);
        const head = uniq.slice(0, limitPerFile).join(',');
        const more = uniq.length > limitPerFile ? ' …(共 ' + uniq.length + ')' : '';
        console.log('      ' + kind + '  @' + head + more);
      }
    }
  };

  console.log('');
  console.log('Chrome 60 静态检查');
  console.log('='.repeat(96));
  console.log(
    '扫描：' + jsFiles.length + ' 个 JS / ' + cssFiles.length + ' 个 CSS / ' + htmlFiles.length + ' 个 HTML' +
      '  根目录：' + roots.map((r) => path.relative(CWD, r) || '.').join(' + '),
  );
  if (modernCount) {
    console.log('跳过：' + modernCount + ' 个现代产物（dist/assets/*.js，target chrome80；Chrome 60 走同名 .legacy.js）');
  }

  print('✖ fatal（解析期就死，必须 0）', fatal, VERBOSE ? 12 : 4);
  print('✖ css-harmful（声明被丢弃致布局异常，必须 0）', harmful, VERBOSE ? 12 : 4);
  print('· css-benign（被忽略但无害，不拦）', benign, 2);

  console.log('');
  console.log('='.repeat(96));
  const ok = fatal.length === 0 && harmful.length === 0;
  console.log(
    (ok ? 'PASS' : 'FAIL') + '  fatal=' + fatal.length + '  css-harmful=' + harmful.length + '  css-benign=' + benign.length,
  );
  if (!ok) process.exitCode = 1;
}

export { scanJs, scanCss, scanHtml };

/* 只有直接 `node scripts/check-chrome60.mjs` 跑时才走 CLI；被 import 时只提供函数 */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
