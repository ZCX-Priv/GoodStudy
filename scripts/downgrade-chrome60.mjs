#!/usr/bin/env node
/**
 * scripts/downgrade-chrome60.mjs
 *
 * 把 resources/ 下用到的 ES2020+ 语法降到 Chrome 60 的解析能力之内。
 *
 * 为什么必须做（不是"可选优化"）：
 *   `?.` `??` `||=` `&&=` `??=` class 字段 `#private` `static {}` `catch {}` `\p{…}` BigInt 字面量
 *   在 Chrome 60 都是**解析期错误**——不是某个函数不执行，而是整个脚本文件作废，一行都不跑。
 *   CyberChef 的 modules/*.js 还是被 importScripts 拉进同一个 Worker 全局作用域的，
 *   一个文件炸掉，整条 Worker 链全断，界面看起来正常、点什么都报错。
 *
 * 做四件事：
 *   1. BigInt 字面量 `16n` → `BigInt(16)`。esbuild 在 target=chrome60 下遇到 BigInt 字面量会
 *      直接报 "Big integer literals are not available" 并拒绝转译，所以必须在它之前先改写。
 *      位运算两侧都要求 BigInt，`BigInt(1)` 与 `1n` 完全等价，现代浏览器上写法变了、行为不变。
 *   2. 正则属性转义 `\p{L}` → 显式字符类。esbuild 不碰正则字面量的内容，而 Chrome 60 解析
 *      /\p{L}/u 会抛 SyntaxError。区间表由 Node 自己的 Unicode 数据现算（0x0 到 0x10FFFF 逐个判定），
 *      不是手写近似——手写的 `[A-Za-z]` 会把中文标点算成字母，markdown 的强调解析会变形。
 *   3. esbuild transform(target=chrome60) 处理其余全部语法。
 *      minifyIdentifiers 必须关掉：modules/*.js 共享同一个 Worker 全局作用域，改名会串味。
 *   4. CyberChef 的 assets/main.js：5 段 Worker 源码是内联在字符串字面量里的，
 *      任何构建工具都进不去字符串内容。做法是「占位符替换 → 整体降级 → 回填降级后的源码」。
 *
 * 幂等：产物首部带 goodstudy:chrome60-downgraded 标记即跳过（esbuild 的私有字段降级不收敛，
 *       同一份产物 transform 两次结果不同，只能靠标记跳过）。
 *
 * 失败即拒绝写盘：每个产物落盘前都用 check-chrome60.mjs 的 scanJs 再扫一遍，命中非 0 就抛错，
 *                 绝不写出「语法合法但在 Chrome 60 上解析不了」的产物。
 *
 * 用法：
 *   node scripts/downgrade-chrome60.mjs           # 执行降级
 *   node scripts/downgrade-chrome60.mjs --check   # 只体检，不写盘
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scanJs } from './check-chrome60.mjs';

const require = createRequire(import.meta.url);
const { transformSync } = require('esbuild');

const MARK = 'goodstudy:chrome60-downgraded';
const BANNER = '/*! ' + MARK + ' */';
const CHECK_ONLY = process.argv.includes('--check');

const CWD = process.cwd();
const RES = path.join(CWD, 'resources');
const MAIN_JS = path.join(RES, '03-cryptography/CyberChef/assets/main.js');
const CYBERCHEF = '03-cryptography/CyberChef/';

/** main.js 里的 5 段内联 Worker（main 自身的 license 锚点不算） */
const WORKERS = ['ZipWorker', 'ChefWorker', 'DishWorker', 'InputWorker', 'LoaderWorker'];

/** 不归本脚本管：hardware 走 ESM 打包，cryptoprac / sm2keygen 的 BigInt 运算另有人负责 */
const EXCLUDE = [
  '01-computer-basics/hardware/',
  '03-cryptography/cryptoprac/',
  '03-cryptography/sm2keygen/',
];

/**
 * 人工维护的课件源码：降级但保留可读排版（不压空白）。
 * 压缩产物（CyberChef、*.min.js、vendor）走压缩模式，否则体积会翻几倍。
 */
const READABLE = new Set([
  '01-computer-basics/bytecode/assets/bytecode.js',
  '01-computer-basics/gui/assets/gui.js',
  '04-assembly/8086game/assets/8086game.js',
  '07-data-analysis/dataanalysis/assets/dataanalysis.js',
]);

const BASE_OPTS = {
  target: ['chrome60'],
  loader: 'js',
  legalComments: 'inline',
  minifyIdentifiers: false, // modules 共享 Worker 全局作用域，改名会串味
  minifySyntax: false,
  charset: 'utf8', // 不设会把 CJK 全转成转义序列，体积直接翻几倍
};
const OPTS_MIN = { ...BASE_OPTS, minifyWhitespace: true };
const OPTS_READ = { ...BASE_OPTS, minifyWhitespace: false };

/* ----------------------------------------------------------------------------
 * 状态机扫描
 * -------------------------------------------------------------------------- */

/**
 * 一次正向扫描，收集字符串字面量与正则字面量的跨度。
 *
 * 为什么不能用「从锚点往回找最近的引号」：esbuild 打印时会按转义成本在 ' 与 " 之间换引号，
 * 单引号字符串里的裸 " 会把回溯定位带偏——实测把 5MB 的 Worker 字符串切成 200 字节，
 * 于是 main.js 被写成一堆 `o()("see ZipWorker.js.LICENSE"` 的碎渣。正向走一遍没有这个歧义。
 */
function scanTokens(code) {
  const strings = [];
  const regexes = [];
  const n = code.length;
  let i = 0;
  let prevChar = '';
  let prevWord = '';

  const regexAllowed = () => {
    if (!prevChar) return true;
    if ('([{,;:=!&|?+-*%^~<>}'.indexOf(prevChar) !== -1) return true;
    return /^(return|typeof|case|in|of|delete|void|instanceof|new|do|else|yield|await|throw)$/.test(prevWord);
  };

  const skipString = (quote) => {
    const start = i;
    i += 1;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === quote) { i += 1; strings.push({ start, end: i }); return; }
      i += 1;
    }
  };

  const skipTemplate = () => {
    i += 1;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i += 1; return; }
      if (c === '$' && code[i + 1] === '{') { i += 2; scanCode(true); continue; }
      i += 1;
    }
  };

  const skipRegex = () => {
    const start = i;
    i += 1;
    let inClass = false;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) { i += 1; break; }
      else if (c === '\n') break;
      i += 1;
    }
    const bodyEnd = i - 1;
    const flagAt = i;
    while (i < n && /[a-z]/.test(code[i])) i += 1;
    regexes.push({ start, bodyEnd, end: i, flags: code.slice(flagAt, i) });
  };

  function scanCode(inTemplate) {
    let depth = 0;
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
        skipTemplate();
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
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          if (depth === 0) { i += 1; return; }
          depth -= 1;
        }
      }

      if (/[A-Za-z_$]/.test(ch)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_$]/.test(code[j])) j += 1;
        prevWord = code.slice(i, j);
        prevChar = code[j - 1];
        i = j;
        continue;
      }
      if (/\s/.test(ch)) { i += 1; continue; }
      prevChar = ch;
      prevWord = '';
      i += 1;
    }
  }

  scanCode(false);
  return { strings, regexes };
}

const WORKER_RE = /see ([A-Za-z]+)\.js\.LICENSE\.txt \*\//g;

function findWorkerAnchors(code) {
  const out = [];
  WORKER_RE.lastIndex = 0;
  let match;
  while ((match = WORKER_RE.exec(code)) !== null) out.push({ name: match[1], index: match.index });
  return out;
}

const decodeStringAt = (code, span) => Function('"use strict";return (' + code.slice(span.start, span.end) + ');')();

/* ----------------------------------------------------------------------------
 * BigInt 字面量
 * -------------------------------------------------------------------------- */

/**
 * `16n` → `BigInt(16)`。
 *
 * 只用 scanJs 报出来的偏移（它已经保证这些偏移落在代码主体、不在字符串/注释/正则里），
 * 再就地往后读完整字面量，所以不会误伤 `"16n"` 这种字符串。
 * 数字分隔符（`1_000`）Chrome 60 也不认，顺手去掉——数值不变。
 */
function rewriteBigIntLiterals(code) {
  const hits = scanJs(code).filter((h) => h.kind === 'bigint-literal');
  if (!hits.length) return { code, count: 0 };

  const reps = [];
  for (const h of hits) {
    let j = h.offset;
    if (code[j] === '0' && /[xXbBoO]/.test(code[j + 1] || '')) {
      j += 2;
      while (j < code.length && /[0-9a-fA-F_]/.test(code[j])) j += 1;
    } else {
      while (j < code.length && /[0-9_]/.test(code[j])) j += 1;
      if (code[j] === '.') {
        j += 1;
        while (j < code.length && /[0-9_]/.test(code[j])) j += 1;
      }
      if (/[eE]/.test(code[j] || '') && /[0-9+-]/.test(code[j + 1] || '')) {
        j += 2;
        while (j < code.length && /[0-9_]/.test(code[j])) j += 1;
      }
    }
    if (code[j] !== 'n') throw new Error('BigInt 字面量定位失败 @' + h.offset);
    reps.push({ start: h.offset, end: j + 1, text: 'BigInt(' + code.slice(h.offset, j).replace(/_/g, '') + ')' });
  }

  reps.sort((a, b) => b.start - a.start);
  let out = code;
  for (const r of reps) out = out.slice(0, r.start) + r.text + out.slice(r.end);
  return { code: out, count: reps.length };
}

/* ----------------------------------------------------------------------------
 * 正则属性转义 \p{…}
 * -------------------------------------------------------------------------- */

const RANGE_CACHE = new Map();
const escapeCodePoint = (cp) => (cp <= 0xffff ? '\\u' + cp.toString(16).padStart(4, '0') : '\\u{' + cp.toString(16) + '}');

/** 用 Node 自己的 Unicode 数据把一个属性名展开成字符类区间表（精确，不是近似） */
function unicodeRanges(prop) {
  if (RANGE_CACHE.has(prop)) return RANGE_CACHE.get(prop);
  let test;
  try {
    test = new RegExp('^\\p{' + prop + '}$', 'u');
  } catch {
    throw new Error('Node 不认识 Unicode 属性 ' + prop + '，无法生成区间表');
  }
  const parts = [];
  let from = -1;
  for (let cp = 0; cp <= 0x10ffff; cp += 1) {
    if (test.test(String.fromCodePoint(cp))) {
      if (from < 0) from = cp;
    } else if (from >= 0) {
      parts.push([from, cp - 1]);
      from = -1;
    }
  }
  if (from >= 0) parts.push([from, 0x10ffff]);
  const text = parts.map(([a, b]) => (a === b ? escapeCodePoint(a) : escapeCodePoint(a) + '-' + escapeCodePoint(b))).join('');
  const info = { text, ranges: parts.length };
  RANGE_CACHE.set(prop, info);
  return info;
}

/**
 * 把正则字面量里的 `\p{L}` 换成显式字符类。
 *
 * 两种作用域要分开处理：
 *   · 已在一个 `[...]` 里 → 直接填区间表（不能再套一层方括号，会变成"匹配 [ 或区间"）；
 *   · 不在字符类里     → 包一层 `[...]`。
 *
 * `\P{…}`（取补集）没法用区间表表达，遇到就停下报错，不猜。
 */
function expandUnicodeProps(code, label) {
  const { regexes } = scanTokens(code);
  const targets = regexes.filter((re) => /\\[pP]\{/.test(code.slice(re.start, re.bodyEnd)));
  if (!targets.length) return { code, notes: [] };

  const reps = [];
  const notes = [];

  for (const re of targets) {
    let unicodeMode = re.flags.indexOf('u') !== -1;
    let injectFlag = false;

    if (!unicodeMode) {
      /* 也有靠运行时 flags 生效的写法：RegExp(/^\p{L}/, "u")（压缩产物里很常见）。
         这种也要按 unicode 模式生成，并且给字面量补上 u —— 否则 \u{…} 在非 unicode 字面量里
         会被当成 `u` 加量词，parse 得过去、语义全错。 */
      const head = code.slice(Math.max(0, re.start - 16), re.start);
      const tail = code.slice(re.end, re.end + 40);
      const call = /RegExp\s*\(\s*$/.exec(head);
      const flags = /^\s*,\s*(['"])([a-z]*)\1/.exec(tail);
      if (!call || !flags || flags[2].indexOf('u') === -1) {
        throw new Error('[' + label + '] 含 \\p{} 的正则既没有 u 标志、也不是 RegExp(…, "u") 的入参，需要人工确认');
      }
      unicodeMode = true;
      injectFlag = true;
    }
    void unicodeMode;

    if (injectFlag) reps.push({ start: re.bodyEnd + 1, end: re.bodyEnd + 1, text: 'u' });

    let k = re.start + 1;
    let inClass = false;
    while (k < re.bodyEnd) {
      const c = code[k];
      if (c === '\\') {
        const nx = code[k + 1];
        if ((nx === 'p' || nx === 'P') && code[k + 2] === '{') {
          const close = code.indexOf('}', k + 3);
          if (close < 0 || close > re.bodyEnd) throw new Error('[' + label + '] \\p{ 没有配平的右花括号');
          const prop = code.slice(k + 3, close).trim();
          if (nx === 'P') throw new Error('[' + label + '] \\P{' + prop + '} 是取补集，区间表表达不了，需要人工处理');
          const info = unicodeRanges(prop);
          reps.push({ start: k, end: close + 1, text: inClass ? info.text : '[' + info.text + ']' });
          notes.push('\\p{' + prop + '} → ' + info.ranges + ' 个区间 / ' + info.text.length + ' 字符');
          k = close + 1;
          continue;
        }
        k += 2;
        continue;
      }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      k += 1;
    }
  }

  reps.sort((a, b) => b.start - a.start);
  let out = code;
  for (const r of reps) out = out.slice(0, r.start) + r.text + out.slice(r.end);
  return { code: out, notes: Array.from(new Set(notes)) };
}

/* ----------------------------------------------------------------------------
 * 降级与断言
 * -------------------------------------------------------------------------- */

/** 语法判据：Chrome 60 解析器会直接报错的那几种写法，一律不许留 */
function assertChrome60Safe(code, label) {
  const hits = scanJs(code);
  if (!hits.length) return;
  const sample = hits.slice(0, 3).map((h) => h.kind + ' @' + h.offset + ' ' + JSON.stringify(code.slice(Math.max(0, h.offset - 60), h.offset + 60)));
  throw new Error('[' + label + '] 仍残留 Chrome 60 解析不了的语法：\n  ' + sample.join('\n  '));
}

function downgradeSource(code, label, opts) {
  if (code.slice(0, 400).indexOf(MARK) !== -1) {
    return { code, state: 'skip（已降级）', notes: [], bigint: 0 };
  }
  const big = rewriteBigIntLiterals(code);
  const uni = expandUnicodeProps(big.code, label);
  const out = transformSync(uni.code, opts).code;
  return { code: out, state: 'downgrade', notes: uni.notes, bigint: big.count };
}

/* ----------------------------------------------------------------------------
 * CyberChef main.js（5 段内联 Worker）
 * -------------------------------------------------------------------------- */

function locateWorkers(source) {
  const { strings } = scanTokens(source);
  const found = [];
  for (const anchor of findWorkerAnchors(source)) {
    if (anchor.name === 'main') continue;
    const span = strings.find((s) => s.start < anchor.index && anchor.index < s.end);
    if (!span) throw new Error('[' + anchor.name + '] 在 main.js 里找不到承载它的字符串字面量');
    found.push({ name: anchor.name, span, source: decodeStringAt(source, span) });
  }
  const missing = WORKERS.filter((name) => !found.some((w) => w.name === name));
  if (missing.length) throw new Error('main.js 里缺少这些内联 Worker：' + missing.join(', '));
  return found;
}

function downgradeMainJs() {
  const label = CYBERCHEF + 'assets/main.js';
  const source = fs.readFileSync(MAIN_JS, 'utf8');

  if (source.slice(0, 400).indexOf(MARK) !== -1) {
    for (const w of locateWorkers(source)) assertChrome60Safe(w.source, 'inline:' + w.name);
    assertChrome60Safe(source, label);
    return { rel: label, state: 'skip（已降级）', before: source.length, after: source.length, kinds: '已降级，未改动', notes: [], workers: [] };
  }

  /* ---- 1. 定位 5 段内联源码（一次正向扫描，10MB 走两遍太亏） ---- */
  const located = locateWorkers(source);

  /* ---- 2. 5 段 Worker 源码先各自降级（此时它们还只是普通字符串） ---- */
  const built = located.map((w) => {
    const res = downgradeSource(w.source, 'inline:' + w.name, OPTS_MIN);
    assertChrome60Safe(res.code, 'inline:' + w.name);
    return { name: w.name, code: res.code, before: w.source.length, after: res.code.length, notes: res.notes, bigint: res.bigint };
  });

  /* ---- 3. 换成占位符，让 esbuild 去降主线程那几处 ?? ---- */
  const placeholder = (name) => '__GS_CHROME60_WORKER_' + name + '__';
  let staged = source;
  for (const w of located.slice().sort((a, b) => b.span.start - a.span.start)) {
    staged = staged.slice(0, w.span.start) + '"' + placeholder(w.name) + '"' + staged.slice(w.span.end);
  }
  const stagedLines = staged.split('\n').length;
  if (stagedLines !== 2) throw new Error('占位符替换把换行带进了 main.js（' + stagedLines + ' 行）');

  const mainOut = transformSync(staged, OPTS_MIN).code;
  const outLines = mainOut.split('\n').length;

  /* ---- 4. 把降级后的 Worker 源码填回占位符 ---- */
  const splices = built.map((w) => {
    const ph = placeholder(w.name);
    const at = mainOut.indexOf(ph);
    if (at < 0) throw new Error('占位符在降级产物里丢了：' + w.name);
    if (mainOut.indexOf(ph, at + 1) !== -1) throw new Error('占位符在降级产物里出现了多次：' + w.name);
    const quote = mainOut[at - 1];
    if ((quote !== '"' && quote !== "'") || mainOut[at + ph.length] !== quote) {
      throw new Error('占位符不在字符串字面量里：' + w.name);
    }
    return { start: at - 1, end: at + ph.length + 1, text: JSON.stringify(w.code) };
  });
  splices.sort((a, b) => b.start - a.start);
  let out = mainOut;
  for (const s of splices) out = out.slice(0, s.start) + s.text + out.slice(s.end);

  /* 换行数必须不变 —— 这就是「Worker 源码被正确转义」的判据：
     JSON.stringify 会把 \n 转成 \\n，只要有一个真换行漏进源码，行数立刻变。 */
  if (out.split('\n').length !== outLines) throw new Error('回填把 Worker 源码里的换行带进了 main.js');
  if (out.slice(0, 200).indexOf('please see main.js.LICENSE.txt') === -1) throw new Error('main.js 的 license 首行丢了');

  const anchorsLeft = findWorkerAnchors(out).filter((a) => a.name !== 'main').map((a) => a.name);
  const missing = WORKERS.filter((n) => anchorsLeft.indexOf(n) === -1);
  if (missing.length) throw new Error('回填后 main.js 少了这些内联 Worker：' + missing.join(', '));

  assertChrome60Safe(out, label);

  out = BANNER + '\n' + out;
  if (!CHECK_ONLY) fs.writeFileSync(MAIN_JS, out);

  return {
    rel: label,
    state: 'downgrade',
    before: source.length,
    after: out.length,
    kinds: '主线程 + ' + built.length + ' 段内联 Worker（见下）',
    notes: Array.from(new Set(built.reduce((acc, w) => acc.concat(w.notes), []))),
    workers: built,
  };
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

const kb = (bytes) => (bytes / 1024).toFixed(0) + ' KB';

function countKinds(hits) {
  const map = new Map();
  for (const h of hits) map.set(h.kind, (map.get(h.kind) || 0) + 1);
  return Array.from(map).map(([kind, n]) => kind + '×' + n).join(' ');
}

function main() {
  if (!fs.existsSync(RES)) throw new Error('找不到 resources 目录：' + RES);

  const rows = [];
  const skipped = [];
  const notes = new Set();
  let clean = 0;

  for (const file of walk(RES, []).filter((f) => /\.js$/i.test(f))) {
    const rel = path.relative(RES, file).split(path.sep).join('/');
    if (EXCLUDE.some((prefix) => rel.indexOf(prefix) === 0)) continue;
    if (path.resolve(file) === path.resolve(MAIN_JS)) continue;

    const source = fs.readFileSync(file, 'utf8');
    const hits = scanJs(source);
    if (!hits.length) { clean += 1; continue; }

    if (source.slice(0, 400).indexOf(MARK) !== -1) {
      assertChrome60Safe(source, rel);
      skipped.push({ rel, reason: '已带 chrome60 标记，跳过' });
      continue;
    }

    const built = downgradeSource(source, rel, READABLE.has(rel) ? OPTS_READ : OPTS_MIN);
    assertChrome60Safe(built.code, rel);

    if (!CHECK_ONLY) fs.writeFileSync(file, BANNER + '\n' + built.code);
    for (const note of built.notes) notes.add(note);
    rows.push({
      rel,
      state: built.state,
      before: source.length,
      after: built.code.length + BANNER.length + 1,
      kinds: countKinds(hits),
      bigint: built.bigint,
      readable: READABLE.has(rel),
    });
  }

  const mainRow = downgradeMainJs();
  for (const note of mainRow.notes) notes.add(note);

  /* ---------- 汇报 ---------- */
  console.log('');
  console.log('Chrome 60 语法降级' + (CHECK_ONLY ? '（体检模式，未写盘）' : ''));
  console.log('-'.repeat(100));
  const all = rows.concat([mainRow]);
  const changedRows = all.filter((row) => row.state !== 'skip（已降级）');
  for (const row of all) {
    console.log(
      String(row.rel).padEnd(62, ' ') +
        kb(row.before).padStart(9, ' ') + ' → ' + kb(row.after).padStart(9, ' ') +
        (row.readable ? '  保留排版' : '  压缩'),
    );
    console.log('    ' + row.kinds + (row.bigint ? '   BigInt 字面量 ' + row.bigint + ' 处' : ''));
  }
  for (const w of mainRow.workers || []) {
    console.log(
      '    inline:' + w.name.padEnd(14, ' ') + kb(w.before).padStart(9, ' ') + ' → ' + kb(w.after).padStart(9, ' ') +
        (w.bigint ? '   BigInt 字面量 ' + w.bigint + ' 处' : ''),
    );
  }
  console.log('-'.repeat(100));
  console.log('改动文件：' + changedRows.length + ' 个' + (CHECK_ONLY ? '（未写盘）' : '（已写盘）') +
    '；扫描 0 命中跳过：' + clean + ' 个' + (skipped.length ? '；已降级跳过：' + skipped.length + ' 个' : ''));
  for (const s of skipped) console.log('  · ' + s.rel + ' —— ' + s.reason);

  if (notes.size) {
    console.log('');
    console.log('\\p{…} 改写（区间表由 Node 的 Unicode 数据现算）：');
    for (const note of notes) console.log('  · ' + note);
  }

  console.log('');
  console.log('语法判据：check-chrome60.mjs 的 scanJs 对每份产物命中 0 处 ✔');
}

try {
  main();
} catch (err) {
  console.error('');
  console.error('降级失败：' + (err && err.message ? err.message : err));
  if (err && err.errors) {
    for (const one of err.errors.slice(0, 5)) console.error('  · ' + one.text);
  }
  process.exit(1);
}
