#!/usr/bin/env node
/**
 * scripts/downgrade-cyberchef-chrome80.mjs
 *
 * 把 CyberChef 官方产物降到 Chrome 80 / Win7 的语法集。
 *
 * 为什么需要这个脚本（不是"可选优化"）：
 *   CyberChef v11 的构建目标已经越过 Chrome 80，产物里出现 ES2021 逻辑赋值（??= ||= &&=）、
 *   ES2022 私有字段（#x）与 static 初始化块。更麻烦的是 5 个 Worker 的源码是以「字符串字面量」
 *   内联在 assets/main.js 里的，任何构建工具都不会碰字符串内容 —— 于是主线程能解析，
 *   `new Blob([源码])` 造出来的 Worker 却一解析就炸（Chrome 80 报 Unexpected token '='）。
 *
 * 做四件事：
 *   1. 静态私有字段（static #x）定向改写 —— esbuild 不降这一类，Chrome 80 也不支持。
 *   2. 内联 Worker 字符串：解出源码 → 降级 → 头部注入运行时 polyfill → 回填成新的字符串字面量
 *      （JSON.stringify 转义，与 new Blob([...]) 语义等价）。
 *   3. 按需加载的 modules/*.js 与 tesseract wasm 胶水原地降级（保留 IIFE，importScripts 可直接用）。
 *   4. 每个产物都过两道自检，任一不过就非零退出、不写盘：
 *      · 语法扫描（??= / ||= / &&= / #private / static {}）
 *      · 运行时执行（丢进 vm 沙箱真的跑一遍）—— 语法合法但跑不通的改写，只有这一关能拦住。
 *      2026-12-08 的事故就是只有第一关：`static#t` 被改成 `static__gs_t`（合法 JS），
 *      语法 0 命中、new Function() 也通过，产物却在模块顶层抛 TypeError，
 *      表现成「界面正常、Serialise 一族的操作点了没反应」。
 *
 * 幂等：产物首部带 goodstudy:chrome80-downgraded 标记即跳过。
 *   实测 Serialise.js 连续 transform 两次结果不同（私有字段降级不收敛），所以只能靠标记跳过。
 *
 * 用法：
 *   node scripts/downgrade-cyberchef-chrome80.mjs            # 执行降级
 *   node scripts/downgrade-cyberchef-chrome80.mjs --check     # 只体检（目标文件），不写盘
 *   node scripts/downgrade-cyberchef-chrome80.mjs --audit     # 全量审计整个 CyberChef 目录，只读
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { transformSync } = require('esbuild');

const MARK = 'goodstudy:chrome80-downgraded';
const BANNER = '/*! ' + MARK + ' */';
const CHECK_ONLY = process.argv.includes('--check');
const AUDIT_ONLY = process.argv.includes('--audit');

const CHEF_DIR = path.resolve(process.cwd(), 'resources/03-cryptography/CyberChef');
const MAIN_JS = path.join(CHEF_DIR, 'assets/main.js');

/** 内联在 main.js 里的 Worker（main 自身的 license 锚点不算） */
const WORKERS = ['ZipWorker', 'ChefWorker', 'DishWorker', 'InputWorker', 'LoaderWorker'];

/**
 * 需要原地降级的独立脚本。
 * 刻意不包含 modules/Image.js 与 modules/PGP.js：它们只有 ?. 与 ??，
 * Chrome 80（V8 8.0）原生支持，改了纯属白增体积。
 */
const STANDALONE = [
  'modules/Code.js',
  'modules/Crypto.js',
  'modules/Hashing.js',
  'modules/Serialise.js',
  'assets/tesseract/tesseract-core.wasm.js',
];

/** esbuild 公共参数：降级但不重命名标识符（modules 共享同一个 Worker 全局作用域，撞名会串味） */
const DOWNGRADE_OPTS = {
  target: ['chrome80'],
  loader: 'js',
  legalComments: 'inline',
  minifyWhitespace: true,
  minifyIdentifiers: false,
  minifySyntax: false,
  charset: 'utf8', // 不设 utf8 会把 CJK 表全转成转义序列，体积直接翻几倍
};

/** Chrome 80 缺失的运行时 API 兜底（ES5）。主线程那份在 i18n/compat.js，两边保持一致。 */
const POLYFILL = [
  '/*! ' + MARK + ' · polyfill: Object.hasOwn / String.replaceAll / Array.at / String.at */',
  '(function () {',
  "  'use strict';",
  '  var hasOwnProp = Object.prototype.hasOwnProperty;',
  '  var define = Object.defineProperty;',
  '  function add(target, name, fn) {',
  '    define(target, name, { value: fn, writable: true, enumerable: false, configurable: true });',
  '  }',
  "  if (typeof Object.hasOwn !== 'function') {",
  "    add(Object, 'hasOwn', function hasOwn(target, key) {",
  '      if (target === null || target === undefined) {',
  "        throw new TypeError('Cannot convert undefined or null to object');",
  '      }',
  '      return hasOwnProp.call(Object(target), key);',
  '    });',
  '  }',
  "  if (typeof String.prototype.replaceAll !== 'function') {",
  "    add(String.prototype, 'replaceAll', function replaceAll(search, replacement) {",
  '      var source = String(this);',
  '      if (search instanceof RegExp) {',
  '        if (!search.global) {',
  "          throw new TypeError('replaceAll must be called with a global RegExp');",
  '        }',
  '        return source.replace(search, replacement);',
  '      }',
  "      var pattern = new RegExp(String(search).replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'), 'g');",
  '      return source.replace(pattern, replacement);',
  '    });',
  '  }',
  '  function toIndex(n, length) {',
  '    var i = Number(n);',
  '    if (i !== i) { i = 0; }',
  '    i = i < 0 ? Math.ceil(i) : Math.floor(i);',
  '    return i < 0 ? length + i : i;',
  '  }',
  "  if (typeof Array.prototype.at !== 'function') {",
  "    add(Array.prototype, 'at', function at(n) {",
  '      var length = this == null ? 0 : this.length >>> 0;',
  '      var i = toIndex(n, length);',
  '      return i < 0 || i >= length ? undefined : this[i];',
  '    });',
  '  }',
  "  if (typeof String.prototype.at !== 'function') {",
  "    add(String.prototype, 'at', function at(n) {",
  '      var source = String(this);',
  '      var i = toIndex(n, source.length);',
  '      return i < 0 || i >= source.length ? undefined : source.charAt(i);',
  '    });',
  '  }',
  '})();',
].join('\n');

/* ---------------------------------- 扫描器 ---------------------------------- */

/**
 * 扫 ??= / ||= / &&= / #private / static {}；注释、字符串、模板（含 ${} 插值）、正则里的一律不算。
 *
 * 模板插值要真的进去扫：内联 Worker 的压缩代码里 `${a}${b}` 很常见，
 * 整体跳过模板会让状态机在后面错位（曾把 `"#each"` 这种普通字符串误报成私有字段）。
 */
function scanBreakers(code) {
  const hits = [];
  const n = code.length;
  let i = 0;
  let prevChar = '';
  let prevWord = '';

  const hit = (kind, at) => {
    hits.push({ kind, at, context: code.slice(Math.max(0, at - 60), at + 60) });
  };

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

  const skipRegex = () => {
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
    while (i < n && /[a-z]/.test(code[i])) i += 1;
  };

  /** 扫代码主体；inTemplate=true 表示身处 ${} 插值，遇到配平的右花括号就交回模板 */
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
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          if (depth === 0) { i += 1; return; }
          depth -= 1;
        }
      }

      if (ch === '?' && nx === '?' && code[i + 2] === '=') {
        hit('??=', i);
        i += 3;
        prevChar = '=';
        prevWord = '';
        continue;
      }
      if (ch === '|' && nx === '|' && code[i + 2] === '=') {
        hit('||=', i);
        i += 3;
        prevChar = '=';
        prevWord = '';
        continue;
      }
      if (ch === '&' && nx === '&' && code[i + 2] === '=') {
        hit('&&=', i);
        i += 3;
        prevChar = '=';
        prevWord = '';
        continue;
      }
      if (ch === '#' && /[A-Za-z_$]/.test(code[i + 1] || '')) {
        hit('#private', i);
        i += 1;
        prevChar = '#';
        prevWord = '';
        continue;
      }
      if (ch === 's' && code.startsWith('static', i) && /[^A-Za-z0-9_$]/.test(code[i + 6] || ' ')) {
        let j = i + 6;
        while (j < n && /\s/.test(code[j])) j += 1;
        if (code[j] === '{') hit('static-block', i);
        i += 6;
        prevChar = 's';
        prevWord = 'static';
        continue;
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

/**
 * 语法判据：Chrome 80 解析器会直接报错的那几种语法，一律不许留。
 *
 * 为什么不用「按 es2020 再压缩一遍比对」：Chrome 80（V8 8.0）其实已经实现了部分 ES2022 的
 * class 字段，按 ES 版本号比对会把本来能跑的代码判成不兼容；这里直接扫会炸解析器的具体语法。
 */
function assertChrome80Safe(code, label) {
  const hits = scanBreakers(code);
  if (!hits.length) return;
  const sample = hits.slice(0, 3).map((h) => h.kind + ' @' + h.at + ' ' + JSON.stringify(h.context));
  throw new Error('[' + label + '] 仍有 Chrome 80 解析不了的语法：\n  ' + sample.join('\n  '));
}

/* -------------------------------- 运行时自检 -------------------------------- */

/**
 * 语法过了 ≠ 跑得通。
 *
 * 上一轮只做语法扫描 + new Function() 解析，两者都放过了 `static__gs_t`（完全合法的 JS），
 * 产物却在模块顶层执行时抛 TypeError，直到用户点操作才暴露 —— 界面正常、功能全废。
 * 所以降级产物必须**真的执行一次**才算过。
 *
 * 沙箱只 mock Worker 里会碰到的宿主环境；tesseract 胶水是 emscripten 产物，依赖完整
 * WebAssembly/self 环境，沙箱里必然失败，它的验收靠「语法 + UMD 收口 + 浏览器实测 OCR」。
 */
const VM_SKIP = {
  'assets/tesseract/tesseract-core.wasm.js': 'emscripten 胶水需完整浏览器环境',
};

function assertRunsWithoutError(code, label) {
  if (VM_SKIP[label]) return 'skip';
  const sandbox = {
    console: { log() {}, info() {}, warn() {}, error() {}, debug() {}, trace() {} },
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    TextEncoder,
    TextDecoder,
    URL,
    URLSearchParams,
    Blob: function Blob() {},
    fetch: () => Promise.resolve(),
    importScripts: () => {},
    postMessage: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    navigator: { userAgent: 'goodstudy-selfcheck' },
    crypto: globalThis.crypto,
    location: { href: 'http://localhost/CyberChef/', protocol: 'http:', pathname: '/CyberChef/' },
  };
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  try {
    const ctx = vm.createContext(sandbox);
    new vm.Script(code, { filename: label }).runInContext(ctx, { timeout: 30000 });
    return 'ok';
  } catch (err) {
    throw new Error(
      '[' + label + '] 降级产物运行时抛错：' + (err && err.message ? err.message : String(err)) +
        '\n  语法合法但跑不通 → 检查 rewriteStaticPrivateFields（历史事故：static#t 被改成 static__gs_t）',
    );
  }
}

/* ---------------------------------- 工具 ---------------------------------- */

function kb(bytes) {
  return (bytes / 1024).toFixed(0) + ' KB';
}

/** 以内联 Worker 的 license 锚点为线索找出所有「worker 源码字符串」 */
function findWorkerAnchors(source) {
  const out = [];
  const re = /see ([A-Za-z]+)\.js\.LICENSE\.txt \*\//g;
  let match;
  while ((match = re.exec(source)) !== null) {
    out.push({ name: match[1], index: match.index });
  }
  return out;
}

/** 从锚点向两侧扩到字符串字面量边界 */
function stringBounds(source, anchorIndex) {
  let start = anchorIndex;
  while (start > 0 && source[start] !== '"' && source[start] !== "'") start -= 1;
  if (start <= 0) return null;
  const quote = source[start];
  let end = start + 1;
  while (end < source.length) {
    const ch = source[end];
    if (ch === '\\') {
      end += 2;
      continue;
    }
    if (ch === quote) break;
    end += 1;
  }
  if (end >= source.length) return null;
  return { start, end: end + 1, quote };
}

function decodeLiteral(source, bounds) {
  const literal = source.slice(bounds.start, bounds.end);
  return Function('"use strict";return (' + literal + ');')();
}

function encodeLiteral(code) {
  return JSON.stringify(code)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** 花括号配对：从 class 关键字位置找到类体结束 */
function findBlockEnd(code, from) {
  let depth = 0;
  for (let i = from; i < code.length; i += 1) {
    const ch = code[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

/**
 * esbuild 不降级「静态私有字段」（static #x），Chrome 80 也不支持。
 * 定向改写：声明改成公有静态字段（Chrome 72 就实装），类体内的引用跟着改。
 * 安全前提：该字段名的所有出现必须全在同一个类体里（本次只有 Serialise.js 的 cbor2 decoder 命中）；
 * 不满足就报错停下，不猜。
 */
function rewriteStaticPrivateFields(code, label) {
  const declRe = /class\s+([A-Za-z_$][\w$]*)\s*\{\s*static\s*#([A-Za-z_$][\w$]*)\s*=/g;
  let out = code;
  const rewrites = [];

  for (let guard = 0; guard < 16; guard += 1) {
    declRe.lastIndex = 0;
    const match = declRe.exec(out);
    if (!match) break;

    const className = match[1];
    const field = match[2];
    const classStart = match.index;
    const classEnd = findBlockEnd(out, classStart);
    if (classEnd < 0) throw new Error('[' + label + '] 找不到 class ' + className + ' 的结束花括号');

    const body = out.slice(classStart, classEnd);
    /* 守卫：同类体里若还有同名「实例私有字段」声明，统一改名会让实例访问漂移 → 语义变化，直接停不猜 */
    if (new RegExp('(^|[;{},\\s])#' + field + '\\s*[=;]').test(body)) {
      throw new Error(
        '[' + label + '] 类 ' + className + ' 同时存在实例字段 #' + field + ' 与静态私有字段 #' + field +
          '，统一改名会改变语义，需要人工处理',
      );
    }
    const reField = new RegExp('#' + field + '(?![A-Za-z0-9_$])', 'g');
    const total = (out.match(reField) || []).length;
    const inBody = (body.match(reField) || []).length;
    if (total === 0 || total !== inBody) {
      throw new Error(
        '[' + label + '] 静态私有字段 #' + field + ' 存在类外引用（' + total + '/' + inBody + '），需要人工处理',
      );
    }

    /* 声明处必须把 static 与字段名分开：terser 产物写的是 `static#t`（紧邻，# 不是标识符字符，语法合法），
       直接替换 #t 会得到 `static__gs_t` —— 那是一个名叫 static__gs_t 的「实例字段」，
       于是所有 `ll.__gs_t` / `this.__gs_t` 全变 undefined，模块一加载就抛 TypeError。
       这个 bug 语法完全合法，语法扫描与 new Function() 都拦不住（2026-12-08 事故就是这么来的）。 */
    const declSafed = body.replace(
      new RegExp('static\\s*#' + field + '(?![A-Za-z0-9_$])', 'g'),
      'static __gs_' + field,
    );
    const rewritten = declSafed.replace(reField, '__gs_' + field);
    out = out.slice(0, classStart) + rewritten + out.slice(classEnd);
    rewrites.push(className + '.static#' + field + ' → static __gs_' + field + '（' + inBody + ' 处）');
  }

  /* 兜底：任何情况下都不许留下 static 与字段名粘在一起的标识符 */
  const glued = /(?:^|[^A-Za-z0-9_$])static__gs_[A-Za-z_$][\w$]*/.exec(out);
  if (glued) {
    throw new Error('[' + label + '] 改写后出现粘连标识符「' + glued[0].trim() + '」：static 与字段名之间缺空格');
  }

  return { code: out, rewrites };
}

/** 把一段 Worker 源码降到 chrome80，并在 license 注释之后注入 polyfill */
function downgradeWorkerSource(name, source) {
  const prepared = rewriteStaticPrivateFields(source, 'inline:' + name);
  const downgraded = transformSync(prepared.code, DOWNGRADE_OPTS).code;
  const licenseEnd = downgraded.indexOf('*/');
  const insertAt = licenseEnd >= 0 && licenseEnd < 400 ? licenseEnd + 2 : 0;
  return {
    code: downgraded.slice(0, insertAt) + '\n' + POLYFILL + '\n' + downgraded.slice(insertAt),
    rewrites: prepared.rewrites,
  };
}

/* ---------------------------------- 全量审计 ---------------------------------- */

function walkJs(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full, out);
    else if (/\.js$/.test(entry.name)) out.push(full);
  }
  return out;
}

function audit() {
  const files = walkJs(CHEF_DIR, []);
  const issues = [];
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const hits = scanBreakers(source);
    if (hits.length) {
      issues.push({ where: path.relative(CHEF_DIR, file), hits: hits.slice(0, 4).map((h) => h.kind + '@' + h.at) });
    }
  }

  const mainSrc = fs.readFileSync(MAIN_JS, 'utf8');
  const mainHits = scanBreakers(mainSrc);
  if (mainHits.length) {
    issues.push({ where: 'assets/main.js（主线程）', hits: mainHits.slice(0, 4).map((h) => h.kind + '@' + h.at) });
  }

  const workerRows = [];
  for (const anchor of findWorkerAnchors(mainSrc)) {
    if (anchor.name === 'main') continue;
    const bounds = stringBounds(mainSrc, anchor.index);
    if (!bounds) { workerRows.push({ name: anchor.name, ok: false, reason: '解不出内联源码' }); continue; }
    const source = decodeLiteral(mainSrc, bounds);
    const hits = scanBreakers(source);
    let parses = true;
    try { new Function(source); } catch { parses = false; }
    workerRows.push({
      name: anchor.name,
      ok: hits.length === 0 && parses,
      hits: hits.slice(0, 4).map((h) => h.kind + '@' + h.at),
      parses,
      polyfill: source.indexOf(MARK) >= 0,
      kb: Math.round(source.length / 1024),
    });
  }

  console.log('');
  console.log('CyberChef 全量审计（Chrome 80 语法集）');
  console.log('-'.repeat(84));
  console.log('扫描文件数：' + files.length + '（含 main.js 与 5 段内联 Worker）');
  console.log('main.js 行数：' + mainSrc.split('\n').length);
  for (const row of workerRows) {
    console.log(
      '  inline:' + row.name.padEnd(14, ' ') +
      (row.ok ? 'OK' : 'FAIL') +
      '  ' + kb(row.kb * 1024).padEnd(10, ' ') +
      'polyfill=' + (row.polyfill ? 'yes' : 'no') +
      (row.hits.length ? '  ' + row.hits.join(',') : ''),
    );
  }
  if (!issues.length) {
    console.log('语法命中：0 处 ✔');
    return;
  }
  console.log('语法命中：');
  for (const one of issues) console.log('  · ' + one.where + ' → ' + one.hits.join(', '));
  process.exitCode = 1;
}

/* ---------------------------------- 主流程 ---------------------------------- */

function main() {
  if (AUDIT_ONLY) {
    audit();
    return;
  }

  if (!fs.existsSync(MAIN_JS)) throw new Error('找不到 ' + MAIN_JS);
  const report = [];
  const edits = [];

  /* ---- 1. main.js 里的 5 段内联 Worker ---- */
  const mainSrc = fs.readFileSync(MAIN_JS, 'utf8');
  const anchors = findWorkerAnchors(mainSrc);
  const seen = new Set();

  for (const anchor of anchors) {
    if (anchor.name === 'main' || WORKERS.indexOf(anchor.name) === -1) continue;
    if (seen.has(anchor.name)) continue;
    seen.add(anchor.name);

    const bounds = stringBounds(mainSrc, anchor.index);
    if (!bounds) throw new Error('定位不到内联字符串边界：' + anchor.name);

    const original = decodeLiteral(mainSrc, bounds);
    const already = original.indexOf(MARK) !== -1;
    const built = already
      ? { code: original, rewrites: [] }
      : downgradeWorkerSource(anchor.name, original);
    const downgraded = built.code;

    assertChrome80Safe(downgraded, 'inline:' + anchor.name);
    new Function(downgraded); // 结构自检：能当普通脚本编译（Worker 是 classic worker）
    const runState = assertRunsWithoutError(downgraded, 'inline:' + anchor.name); // 运行时自检

    if (!already) {
      edits.push({ start: bounds.start, end: bounds.end, text: encodeLiteral(downgraded) });
    }
    report.push({
      target: 'inline:' + anchor.name,
      state: already ? 'skip（已降级）' : 'downgrade',
      before: original.length,
      after: downgraded.length,
      run: runState,
      notes: built.rewrites,
    });
  }

  const missing = WORKERS.filter((name) => !seen.has(name));
  if (missing.length) throw new Error('main.js 里缺少这些内联 Worker：' + missing.join(', '));

  /* ---- 2. 独立脚本原地降级 ---- */
  const standaloneReport = [];
  for (const rel of STANDALONE) {
    const file = path.join(CHEF_DIR, rel.split('/').join(path.sep));
    if (!fs.existsSync(file)) throw new Error('找不到 ' + rel);
    const source = fs.readFileSync(file, 'utf8');
    const already = source.slice(0, 400).indexOf(MARK) !== -1;
    if (already) {
      assertChrome80Safe(source, rel);
      const runState = assertRunsWithoutError(source, rel); // 已降级产物同样要能跑
      standaloneReport.push({ file: rel, state: 'skip（已降级）', before: source.length, after: source.length, run: runState, notes: [] });
      continue;
    }
    const prepared = rewriteStaticPrivateFields(source, rel);
    const downgraded = transformSync(prepared.code, DOWNGRADE_OPTS).code;
    assertChrome80Safe(downgraded, rel);
    const runState = assertRunsWithoutError(downgraded, rel);
    /* 结构自检：esbuild 会在文件顶部注入 helper，IIFE 被推后，所以全文找包裹、看尾部收口。
       modules/*.js 必须保持「webpack IIFE 收口」，它们是被 importScripts 拉进 Worker 全局作用域的；
       tesseract 的胶水是 UMD 尾（module.exports 分支），只要包裹还在即可。 */
    const hasWrap = /\(\s*\(\s*\)\s*=>|\(\s*function\s*\(\s*\)/.test(downgraded);
    const closed = downgraded.trimEnd().slice(-160).indexOf('})();') !== -1;
    if (!hasWrap || (rel.indexOf('modules/') === 0 && !closed)) {
      throw new Error('[' + rel + '] 结构异常：IIFE 包裹或收口不见了');
    }
    if (!CHECK_ONLY) fs.writeFileSync(file, BANNER + '\n' + downgraded);
    standaloneReport.push({
      file: rel,
      state: 'downgrade',
      before: source.length,
      after: downgraded.length + BANNER.length + 1,
      run: runState,
      notes: prepared.rewrites,
    });
  }

  /* ---- 3. main.js 回填（从后往前替换，避免索引漂移） ---- */
  let mainAfter = mainSrc.length;
  if (edits.length && !CHECK_ONLY) {
    edits.sort((a, b) => b.start - a.start);
    let out = mainSrc;
    for (const one of edits) out = out.slice(0, one.start) + one.text + out.slice(one.end);

    assertChrome80Safe(out, 'assets/main.js');
    const lines = out.split('\n').length;
    if (lines !== 2) throw new Error('main.js 行数变了（' + lines + '），worker 字符串没有被正确转义');
    if (out.slice(0, 200).indexOf('For license information please see main.js.LICENSE.txt') === -1) {
      throw new Error('main.js 首行 license 注释丢了');
    }
    fs.writeFileSync(MAIN_JS, out);
    mainAfter = out.length;
  } else if (!edits.length) {
    const lines = mainSrc.split('\n').length;
    if (lines !== 2) throw new Error('main.js 行数异常（' + lines + '）');
    assertChrome80Safe(mainSrc, 'assets/main.js');
    mainAfter = mainSrc.length;
  }

  /* ---- 4. 汇报 ---- */
  const rows = report.concat(
    standaloneReport.map((r) => ({ target: r.file, state: r.state, before: r.before, after: r.after, run: r.run, notes: r.notes })),
  );
  console.log('');
  console.log('CyberChef → Chrome 80 降级' + (CHECK_ONLY ? '（体检模式，未写盘）' : ''));
  console.log('-'.repeat(84));
  for (const row of rows) {
    const label = String(row.target || '').padEnd(46, ' ');
    console.log(label + String(row.state).padEnd(16, ' ') + kb(row.before) + ' → ' + kb(row.after) + (row.run ? '  run=' + row.run : ''));
    for (const note of row.notes || []) console.log('    · ' + note);
  }
  console.log('-'.repeat(84));
  console.log('main.js: ' + kb(mainSrc.length) + ' → ' + kb(mainAfter));
  const requires = report.concat(standaloneReport).filter((r) => r.state === 'downgrade').length;
  console.log('本轮需要改动的目标：' + requires + ' 个' + (CHECK_ONLY ? '' : '（已写盘）'));
  console.log('语法判据：??= / ||= / &&= / #private / static {} 命中 0 处 ✔');
  const skipped = rows.filter((r) => r.run === 'skip').map((r) => String(r.target).split('/').pop());
  console.log('运行判据：产物在 vm 沙箱里实际执行 0 异常 ✔' + (skipped.length ? '（跳过：' + skipped.join('、') + '）' : ''));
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
