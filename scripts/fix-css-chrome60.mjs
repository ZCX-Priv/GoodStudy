#!/usr/bin/env node
/**
 * scripts/fix-css-chrome60.mjs
 *
 * 把 resources/ 下的 CSS 改造成「Chrome 60 能懂、现代浏览器零差异」的渐进增强形态。
 *
 * 铁律：
 *   - 只追加声明，绝不删除 / 修改 / 重排现有声明。
 *   - 老写法在前，新写法在后；现代浏览器自动用后一条覆盖。
 *   - 幂等：已有 grid-gap 同值声明、已有同属性 fallback、已有前缀，都跳过。
 *
 * 处理项：
 *   1. grid 容器的 gap -> 前面补同值 grid-gap（以 check-chrome60.mjs 的命中为准，
 *      包括 @media 块里被扫描器一并计入的少量 flex gap；grid-gap 在 flex 容器里
 *      会被 Chrome 60 忽略、在现代浏览器里是同值别名，因此无视觉影响）。
 *   2. min()/max()/clamp() -> 前面补 Chrome 60 能懂的静态/等价声明。
 *      - width: min(<固定px>, <流式值>) 用 `width: <流式值>; max-width: <固定px>;`
 *        等价还原（比单个静态 px 更精确：宽屏不放大、窄屏不溢出）。
 *      - 其余按 1024px 视口折算静态值，clamp 取 max(a, b) 再夹到 [a, c]。
 *   3. 逻辑属性 -> 前面补 margin-left/right、padding-top/bottom 等物理属性。
 *   4. appearance / mask-image 补 -webkit- 前缀；overflow-wrap:anywhere 补 word-break。
 *   5. CyberChef .toast 的 backdrop-filter：追加 @supports not (...) 实色兜底
 *      （不能直接写 background-color，否则现代浏览器也会变成不透明，破坏零差异）。
 *
 * 用法：
 *   node scripts/fix-css-chrome60.mjs                 # 原地修改 resources/
 *   node scripts/fix-css-chrome60.mjs --dry-run       # 只打印将要改什么
 *   node scripts/fix-css-chrome60.mjs --root=resources --verbose
 */

import fs from 'node:fs';
import path from 'node:path';
import { scanCss } from './check-chrome60.mjs';

const CWD = process.cwd();
const ARG = process.argv.slice(2);
const ROOT = path.resolve(CWD, (ARG.find((a) => a.startsWith('--root=')) || '').split('=')[1] || 'resources');
const DRY_RUN = ARG.includes('--dry-run');
const VERBOSE = ARG.includes('--verbose');
const SKIP_DIRS = new Set(['node_modules', '.git', '.cache', '.moss', 'analysis', 'dist']);

/* ----------------------------------------------------------------------------
 * 基础工具
 * -------------------------------------------------------------------------- */

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else if (/\.css$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const norm = (v) => v.replace(/\s+/g, ' ').trim();

function lineOfFactory(code) {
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

/** 按顶层分隔符切分（忽略括号与引号内部） */
function splitTopLevel(input, sep) {
  const out = [];
  let buf = '';
  let depth = 0;
  let quote = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quote) {
      buf += ch;
      if (ch === '\\') {
        buf += input[i + 1] || '';
        i += 1;
      } else if (ch === quote) {
        quote = '';
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    if (ch === sep && depth === 0) {
      out.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  out.push(buf.trim());
  return out.filter((x, i) => x !== '' || i === 0);
}

/* ----------------------------------------------------------------------------
 * CSS 规则解析（保留绝对偏移，供插入使用）
 * -------------------------------------------------------------------------- */

function parseCssRules(code) {
  const rules = [];
  const n = code.length;
  const lineOf = lineOfFactory(code);

  function skipComment(i, end) {
    const close = code.indexOf('*/', i + 2);
    return close < 0 || close >= end ? end : close + 2;
  }

  function skipString(i, end, quote) {
    i += 1;
    while (i < end) {
      if (code[i] === '\\') i += 2;
      else if (code[i] === quote) return i + 1;
      else i += 1;
    }
    return end;
  }

  function findMatchingBrace(open, end) {
    let depth = 1;
    let i = open + 1;
    while (i < end) {
      const ch = code[i];
      if (ch === '/' && code[i + 1] === '*') {
        i = skipComment(i, end);
        continue;
      }
      if (ch === '"' || ch === "'") {
        i = skipString(i, end, ch);
        continue;
      }
      if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) return i;
      }
      i += 1;
    }
    return end;
  }

  function parseDecls(start, end, rule) {
    let bufStart = start;
    let depth = 0;
    let quote = '';

    const push = (s, e) => {
      let j = s;
      for (;;) {
        while (j < e && /\s/.test(code[j])) j += 1;
        if (code[j] === '/' && code[j + 1] === '*') {
          const next = skipComment(j, e);
          if (next >= e) {
            j = e;
            break;
          }
          j = next;
          continue;
        }
        break;
      }
      if (j >= e) return;
      const raw = code.slice(j, e);
      const idx = raw.indexOf(':');
      if (idx < 0) return;
      const prop = raw.slice(0, idx).trim().toLowerCase();
      if (!/^[-a-z]+$/.test(prop)) return;
      rule.decls.push({
        prop,
        value: raw.slice(idx + 1).trim(),
        start: j,
        end: e,
        line: lineOf(j),
        rule,
      });
    };

    for (let i = start; i < end; i += 1) {
      const ch = code[i];
      if (ch === '/' && code[i + 1] === '*') {
        i = skipComment(i, end) - 1;
        continue;
      }
      if (quote) {
        if (ch === '\\') i += 1;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      else if (ch === ';' && depth === 0) {
        push(bufStart, i);
        bufStart = i + 1;
      }
    }
    push(bufStart, end);
  }

  function walk(start, end, parents) {
    let i = start;
    let segStart = start;
    while (i < end) {
      const ch = code[i];
      if (ch === '/' && code[i + 1] === '*') {
        i = skipComment(i, end);
        continue;
      }
      if (ch === '"' || ch === "'") {
        i = skipString(i, end, ch);
        continue;
      }
      if (ch === ';') {
        segStart = i + 1;
        i += 1;
        continue;
      }
      if (ch === '{') {
        const prelude = code.slice(segStart, i).trim();
        const close = findMatchingBrace(i, end);
        const bodyStart = i + 1;
        const bodyEnd = Math.min(close, end);
        if (/^@(media|supports|keyframes|-webkit-keyframes)\b/i.test(prelude)) {
          walk(bodyStart, bodyEnd, [...parents, prelude]);
        } else {
          const rule = {
            selector: prelude,
            decls: [],
            start: segStart,
            end: close,
            line: lineOf(segStart),
            parents,
          };
          parseDecls(bodyStart, bodyEnd, rule);
          rules.push(rule);
        }
        i = close + 1;
        segStart = i;
        continue;
      }
      if (ch === '}') {
        i += 1;
        segStart = i;
        continue;
      }
      i += 1;
    }
  }

  walk(0, n, []);
  return rules;
}

/* ----------------------------------------------------------------------------
 * 声明文本 / 插入格式
 * -------------------------------------------------------------------------- */

function declInfo(code, d) {
  let raw = code.slice(d.start, d.end).replace(/\/\*[\s\S]*?\*\//g, '').trim();
  const idx = raw.indexOf(':');
  const after = raw.slice(idx + 1);
  const lead = (after.match(/^[ \t]*/) || [''])[0];
  let value = after.trim();
  let important = '';
  const im = value.match(/!\s*important\s*$/i);
  if (im) {
    important = ' !important';
    value = value.slice(0, im.index).trim();
  }
  return { colon: ':' + lead, value, important };
}

function makeDecl(code, d, prop, valueOverride) {
  const { colon, value, important } = declInfo(code, d);
  return `${prop}${colon}${valueOverride === undefined ? value : valueOverride}${important}`;
}

/** min/max/clamp 的静态折算（1024px 视口；% 按同一基准） */
const VIEWPORT_W = 1024;
const VIEWPORT_H = 768;

function evalStatic(expr) {
  let s = expr.trim();
  const calc = s.match(/^calc\(([\s\S]*)\)$/i);
  if (calc) s = calc[1];
  s = s.replace(/\s+/g, '');
  if (!/^[+\-]?[\d.]/.test(s)) return null;
  const tokens = s.match(/[+-]?(?:\d*\.?\d+)(?:px|%|vw|vh|vmin|vmax)?/gi);
  if (!tokens) return null;
  let total = 0;
  for (const token of tokens) {
    const m = token.match(/^([+-]?)(\d*\.?\d+)(px|%|vw|vh|vmin|vmax)?$/i);
    if (!m) return null;
    const sign = m[1] === '-' ? -1 : 1;
    const num = parseFloat(m[2]);
    const unit = (m[3] || 'px').toLowerCase();
    let px = num;
    if (unit === '%' || unit === 'vw') px = (num / 100) * VIEWPORT_W;
    else if (unit === 'vh') px = (num / 100) * VIEWPORT_H;
    else if (unit === 'vmin') px = (num / 100) * Math.min(VIEWPORT_W, VIEWPORT_H);
    else if (unit === 'vmax') px = (num / 100) * Math.max(VIEWPORT_W, VIEWPORT_H);
    total += sign * px;
  }
  return total;
}

function fixedPx(expr) {
  const m = expr.trim().match(/^(\d*\.?\d+)px$/i);
  return m ? parseFloat(m[1]) : null;
}

function isFluid(expr) {
  return /%|vw|vh|vmin|vmax/i.test(expr) || /calc\(/i.test(expr);
}

function hasTopLevelOperator(expr) {
  let depth = 0;
  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (depth === 0 && (ch === '+' || ch === '-') && i > 0 && expr[i - 1] === ' ') return true;
  }
  return false;
}

function fluidCss(expr) {
  const s = expr.trim();
  if (/^calc\(/i.test(s)) return s;
  if (hasTopLevelOperator(s)) return `calc(${s})`;
  return s;
}

function staticFallback(expr) {
  const m = expr.trim().match(/^(min|max|clamp)\s*\(([\s\S]*)\)$/i);
  if (!m) return null;
  const type = m[1].toLowerCase();
  const args = splitTopLevel(m[2], ',');
  if (type === 'clamp') {
    if (args.length !== 3) return null;
    const b = fixedPx(args[1]);
    if (b !== null) return `${Math.round(b)}px`;
    const av = evalStatic(args[0]);
    const bv = evalStatic(args[1]);
    const cv = evalStatic(args[2]);
    if (av === null || bv === null || cv === null) return null;
    return `${Math.round(Math.min(Math.max(av, bv), cv))}px`;
  }
  const nums = args.map((a) => fixedPx(a) ?? evalStatic(a));
  if (nums.some((x) => x === null)) return null;
  const value = type === 'min' ? Math.min(...nums) : Math.max(...nums);
  return `${Math.round(value)}px`;
}

function functionFallback(code, d, rule) {
  const { value, colon, important } = declInfo(code, d);
  const m = value.match(/^(min|max|clamp)\s*\(([\s\S]*)\)$/i);
  if (!m) return null;
  const type = m[1].toLowerCase();
  const args = splitTopLevel(m[2], ',');
  const targets = [];

  if (type === 'min' && args.length === 2 && d.prop === 'width') {
    const aFixed = fixedPx(args[0]);
    const bFixed = fixedPx(args[1]);
    const aFluid = isFluid(args[0]);
    const bFluid = isFluid(args[1]);
    const existingWidth = rule.decls.some(
      (x) => x.prop === 'width' && x !== d && !/\b(clamp|min|max)\s*\(/i.test(x.value),
    );
    const hasMaxWidth = rule.decls.some((x) => x.prop === 'max-width');
    // 上一次运行已经补过 width + max-width（或原规则本来就有），直接视为已处理。
    if (hasMaxWidth && existingWidth) return [];
    if (!hasMaxWidth && ((aFixed !== null && bFluid) || (bFixed !== null && aFluid))) {
      const fixed = aFixed !== null ? args[0].trim() : args[1].trim();
      const fluid = aFixed !== null ? args[1].trim() : args[0].trim();
      targets.push(`width${colon}${fluidCss(fluid)}${important}`);
      targets.push(`max-width${colon}${fixed}${important}`);
      return targets;
    }
  }

  const staticValue = staticFallback(value);
  if (!staticValue) return null;
  targets.push(`${d.prop}${colon}${staticValue}${important}`);
  return targets;
}

/* ----------------------------------------------------------------------------
 * 逻辑属性
 * -------------------------------------------------------------------------- */

function logicalTargets(prop) {
  const m = prop.match(/^(margin|padding|inset|border)-(inline|block)(?:-(start|end))?(?:-(color|style|width))?$/);
  if (!m) return null;
  const base = m[1];
  const axis = m[2];
  const pos = m[3];
  const sub = m[4];
  const sides = axis === 'inline' ? ['left', 'right'] : ['top', 'bottom'];
  const picked = pos ? [pos === 'start' ? sides[0] : sides[1]] : sides;
  return {
    base,
    sub,
    targets: picked.map((side) => `${base}-${side}${sub ? '-' + sub : ''}`),
    splittable: picked.length === 2 && !(base === 'border' && !sub),
  };
}

function logicalFallbacks(code, d) {
  const map = logicalTargets(d.prop);
  if (!map) return null;
  const { value, colon, important } = declInfo(code, d);
  const parts = map.splittable ? splitTopLevel(value, ' ') : [];
  const values = parts.length === 2 ? parts : map.targets.map(() => value);
  return map.targets.map((prop, i) => `${prop}${colon}${values[i]}${important}`);
}

/* ----------------------------------------------------------------------------
 * 主修复流程
 * -------------------------------------------------------------------------- */

function fixCss(code, file) {
  const rules = parseCssRules(code);
  const decls = rules
    .flatMap((r) => r.decls)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const insertions = new Map(); // pos -> { decl, lines, categories:Set }
  const stats = { gap: 0, fn: 0, logical: 0, prefix: 0, backdrop: 0 };

  const addAt = (d, lines, category) => {
    if (!lines.length) return;
    let slot = insertions.get(d.start);
    if (!slot) {
      slot = { decl: d, lines: [], categories: new Set() };
      insertions.set(d.start, slot);
    }
    for (const line of lines) {
      if (!slot.lines.includes(line)) slot.lines.push(line);
    }
    slot.categories.add(category);
  };

  /* ---- 1/2：扫描器判定的 gap 与 min/max/clamp ---- */
  const harmful = scanCss(code).harmful;
  const seen = new Set();
  for (const hit of harmful) {
    let pred;
    let category;
    if (hit.kind.includes('grid-gap')) {
      pred = (d) => d.prop === 'gap';
      category = 'gap';
    } else if (hit.kind.includes('min()')) {
      pred = (d) => /\b(clamp|min|max)\s*\(/i.test(d.value);
      category = 'fn';
    } else {
      continue;
    }
    const d = decls.find((x) => x.start >= hit.offset && pred(x));
    if (!d || seen.has(category + ':' + d.start)) continue;
    seen.add(category + ':' + d.start);

    if (category === 'gap') {
      const same = d.rule.decls.some(
        (x) => x.prop === 'grid-gap' && norm(x.value) === norm(d.value),
      );
      if (same) continue;
      addAt(d, [makeDecl(code, d, 'grid-gap')], 'gap');
      stats.gap += 1;
    } else {
      const lines = functionFallback(code, d, d.rule);
      if (!lines) continue;
      addAt(d, lines, 'fn');
      stats.fn += 1;
    }
  }

  /* ---- 3：逻辑属性（全量按规则块补齐，不止扫描器命中） ---- */
  for (const rule of rules) {
    const existing = new Set(rule.decls.map((x) => x.prop + '|' + norm(x.value)));
    for (const d of rule.decls) {
      const map = logicalTargets(d.prop);
      if (!map) continue;
      const candidates = logicalFallbacks(code, d) || [];
      const missing = candidates.filter((line) => {
        const prop = line.slice(0, line.indexOf(':')).trim().toLowerCase();
        const value = line.slice(line.indexOf(':') + 1).trim();
        return !existing.has(prop + '|' + norm(value));
      });
      if (!missing.length) continue;
      addAt(d, missing, 'logical');
      stats.logical += missing.length;
    }
  }

  /* ---- 4：前缀与断词兜底 ---- */
  for (const rule of rules) {
    const props = new Set(rule.decls.map((x) => x.prop));
    for (const d of rule.decls) {
      if (d.prop === 'appearance' && !props.has('-webkit-appearance')) {
        addAt(d, [makeDecl(code, d, '-webkit-appearance')], 'prefix');
        stats.prefix += 1;
      }
      if (d.prop === 'mask-image' && !props.has('-webkit-mask-image')) {
        addAt(d, [makeDecl(code, d, '-webkit-mask-image')], 'prefix');
        stats.prefix += 1;
      }
      if (d.prop === 'overflow-wrap' && /^anywhere$/i.test(declInfo(code, d).value)) {
        const hasWordBreak = rule.decls.some((x) => x.prop === 'word-break');
        if (!hasWordBreak) {
          const { important } = declInfo(code, d);
          addAt(d, [`word-break: break-word${important}`], 'prefix');
          stats.prefix += 1;
        }
      }
    }
  }

  /* ---- 5：backdrop-filter 的 @supports 不透明兜底 ---- */
  let backdropSelector = '';
  for (const rule of rules) {
    const backdrop = rule.decls.find((x) => x.prop === 'backdrop-filter');
    if (!backdrop) continue;
    const bgs = rule.decls.filter((x) => x.prop === 'background-color');
    const opaque = bgs.some((bg) => bg.start < backdrop.start && isOpaqueColor(declInfo(code, bg).value));
    if (!opaque) {
      backdropSelector = rule.selector;
      stats.backdrop += 1;
      break;
    }
  }

  /* ---- 应用插入（同一位置按行序合并） ---- */
  let out = code;
  const ordered = Array.from(insertions.values()).sort((a, b) => b.decl.start - a.decl.start);
  for (const slot of ordered) {
    const d = slot.decl;
    const lineStart = out.lastIndexOf('\n', d.start - 1) + 1;
    const before = out.slice(lineStart, d.start);
    const multiline = /^\s*$/.test(before);
    const indent = multiline ? before : '';
    const newline = out.includes('\r\n') ? '\r\n' : '\n';
    const sep = multiline ? newline + indent : ' ';
    let text = slot.lines.map((x) => x + ';').join(sep) + sep;
    // @media 内规则的第一条声明：扫描器按 `;` 切 chunk 时会把选择器并进属性名，
    // 认不出我们刚补的 fallback。补一个空声明 `;`（CSS 合法、两端浏览器都忽略），
    // 让 fallback 成为独立 chunk；不影响渲染与声明顺序。
    if (
      slot.categories.has('fn') &&
      slot.decl.rule.parents &&
      slot.decl.rule.parents.length > 0 &&
      slot.decl.rule.decls[0] === slot.decl
    ) {
      text = ';' + text;
    }
    out = out.slice(0, d.start) + text + out.slice(d.start);
  }

  if (backdropSelector) {
    const newline = out.includes('\r\n') ? '\r\n' : '\n';
    const marker = '/* Chrome 60：backdrop-filter 不支持，改用不透明背景 */';
    if (!out.includes(marker)) {
      if (!out.endsWith('\n')) out += newline;
      out +=
        marker + newline +
        `@supports not (backdrop-filter: blur(10px)) {` + newline +
        `  ${backdropSelector} {` + newline +
        `    background-color: #fff;` + newline +
        `  }` + newline +
        `}` + newline;
    }
  }

  /* ---- 结构守卫：花括号数量必须不变 ---- */
  const countBraces = (text) => {
    let open = 0;
    let close = 0;
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '/' && text[i + 1] === '*') {
        const end = text.indexOf('*/', i + 2);
        i = end < 0 ? text.length : end + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const quote = ch;
        i += 1;
        while (i < text.length) {
          if (text[i] === '\\') i += 2;
          else if (text[i] === quote) {
            i += 1;
            break;
          } else i += 1;
        }
        continue;
      }
      if (ch === '{') open += 1;
      else if (ch === '}') close += 1;
      i += 1;
    }
    return { open, close };
  };
  const before = countBraces(code);
  const after = countBraces(out);
  // 允许追加完整的 @supports 块（成对增加），但不允许改变原有括号平衡。
  if (
    after.open < before.open ||
    after.close < before.close ||
    after.open - after.close !== before.open - before.close ||
    after.open !== after.close
  ) {
    throw new Error(`${file}: 花括号数量异常（${before.open}/${before.close} -> ${after.open}/${after.close}），拒绝写盘`);
  }

  return { code: out, stats };
}

function isOpaqueColor(value) {
  const v = value.trim().toLowerCase();
  if (!v || v === 'transparent') return false;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(v)) return true;
  if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/.test(v)) return false; // 带 alpha 的 hex，Chrome 60 也不认
  const rgba = v.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const parts = rgba[1].split(/[,\s/]+/).filter(Boolean);
    if (parts.length >= 4) return parseFloat(parts[3]) >= 1;
    return true;
  }
  if (/^[a-z]+$/.test(v)) return true; // 命名颜色（white/black…）默认不透明
  return false;
}

/* ----------------------------------------------------------------------------
 * CLI
 * -------------------------------------------------------------------------- */

function main() {
  const files = walk(ROOT, []).sort();
  const totals = { gap: 0, fn: 0, logical: 0, prefix: 0, backdrop: 0 };
  let changedFiles = 0;
  const rows = [];

  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    const rel = path.relative(CWD, file);
    let result;
    try {
      result = fixCss(code, rel);
    } catch (error) {
      console.error('✖ ' + error.message);
      process.exitCode = 1;
      continue;
    }
    const count =
      result.stats.gap + result.stats.fn + result.stats.logical + result.stats.prefix + result.stats.backdrop;
    if (!count || result.code === code) continue;
    changedFiles += 1;
    for (const key of Object.keys(totals)) totals[key] += result.stats[key];
    rows.push({ rel, ...result.stats, count });
    if (!DRY_RUN) fs.writeFileSync(file, result.code, 'utf8');
  }

  if (VERBOSE || DRY_RUN) {
    for (const row of rows) {
      const parts = [];
      if (row.gap) parts.push(`gap ${row.gap}`);
      if (row.fn) parts.push(`fn ${row.fn}`);
      if (row.logical) parts.push(`逻辑 ${row.logical}`);
      if (row.prefix) parts.push(`前缀 ${row.prefix}`);
      if (row.backdrop) parts.push(`backdrop ${row.backdrop}`);
      console.log(`  ${row.rel}: ${parts.join('，')}（共 ${row.count}）`);
    }
  }

  console.log('');
  console.log(
    (DRY_RUN ? 'DRY-RUN ' : '') +
      `CSS 处理完成：文件 ${changedFiles} 个，` +
      `gap ${totals.gap}，min/max/clamp ${totals.fn}，逻辑属性 ${totals.logical}，` +
      `前缀/断词 ${totals.prefix}，backdrop ${totals.backdrop}`,
  );
  if (DRY_RUN) console.log('（未写入磁盘；去掉 --dry-run 执行）');
}

main();
