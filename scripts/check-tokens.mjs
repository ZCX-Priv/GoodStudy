#!/usr/bin/env node
/**
 * 令牌一致性校验：docs/01-tokens.md ↔ resources/_shared/courseware-kit.css ↔ src/styles/tokens.css
 *
 * 规则：
 *   1. 文档「色彩（白昼）」表里的每个令牌，必须同时存在于两个 css 的 :root，且值相同。
 *   2. 文档「色彩（夜间）」表里的每个令牌，必须同时存在于两个 css 的夜间块，且值相同。
 *   3. 文档其余令牌（字号/间距/圆角/阴影/动效）只校验 kit.css（宿主壳层用不到）。
 *   4. kit.css 与 tokens.css 重叠的色彩令牌值必须一致，不一致即报错。
 *
 * 用法：node scripts/check-tokens.mjs   （或 bun scripts/check-tokens.mjs）
 * 退出码：0 通过，1 有差异
 */
import fs from 'node:fs';

const DOC = 'docs/01-tokens.md';
const KIT = 'resources/_shared/courseware-kit.css';
const HOST = 'src/styles/tokens.css';

function readBlock(css, startPattern) {
  const start = css.search(startPattern);
  if (start < 0) return {};
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  const body = css.slice(open + 1, close);
  const out = {};
  for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    out[m[1]] = norm(m[2]);
  }
  return out;
}

function readDocSection(md, fromHeading, toHeading) {
  const start = md.indexOf(fromHeading);
  if (start < 0) return '';
  const end = toHeading ? md.indexOf(toHeading, start) : md.length;
  return md.slice(start, end < 0 ? md.length : end);
}

/** 归一化：去掉空白与 "0.55 / .55"、"0.10 / .1" 这类等价写法差异 */
function norm(value) {
  return String(value)
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/(^|[^\d])0\./g, '$1.')
    .replace(/\.(\d+?)0+(?=[,)]|$)/g, '.$1');
}

/** 只在课件层定义、宿主不需要的令牌（不作为错误） */
function kitOnlyToken(name) {
  return (
    name === '--overlay' ||
    /^--(fs|lh|sp|dur)-/.test(name) ||
    name === '--measure' ||
    name === '--ease'
  );
}

function pairs(text) {
  const out = {};
  for (const line of text.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').map((c) => c.trim());
    const name = (cells[1] || '').match(/^`(--[a-z0-9-]+)`$/);
    const value = (cells[2] || '').match(/^`([^`]+)`$/);
    if (name && value) out[name[1]] = norm(value[1]);
  }
  return out;
}

const doc = fs.readFileSync(DOC, 'utf8');
const kitCss = fs.readFileSync(KIT, 'utf8');
const hostCss = fs.readFileSync(HOST, 'utf8');

const kitLight = readBlock(kitCss, /:root\s*\{/);
const kitDark = readBlock(kitCss, /html\[data-theme="dark"\]\s*\{/);
const hostLight = readBlock(hostCss, /:root\s*\{/);
const hostDark = readBlock(hostCss, /:root\[data-theme="dark"\]\s*\{/);

const docLight = pairs(readDocSection(doc, '## 2. 色彩（白昼）', '## 3. 色彩（夜间）'));
const docDark = pairs(readDocSection(doc, '## 3. 色彩（夜间）', '## 4. 语义色'));
const docRest = pairs(
  readDocSection(doc, '## 5. 排版', '## 11. 禁止事项').replace(/^.*## 4\. 语义色[\s\S]*?(?=## 5\.)/m, '')
);

const errors = [];
const warnings = [];

function checkColor(label, docPairs, kitBlock, hostBlock) {
  for (const [name, value] of Object.entries(docPairs)) {
    if (kitBlock[name] === undefined) {
      errors.push(`${label} ${name}：kit.css 未定义（文档写 ${value}）`);
    } else if (kitBlock[name] !== value) {
      errors.push(`${label} ${name}：kit.css 是 ${kitBlock[name]}，文档写 ${value}`);
    }
    if (hostBlock[name] === undefined) {
      if (!kitOnlyToken(name)) {
        errors.push(`${label} ${name}：host tokens.css 未定义（文档写 ${value}）`);
      }
    } else if (hostBlock[name] !== value) {
      errors.push(`${label} ${name}：host tokens.css 是 ${hostBlock[name]}，文档写 ${value}`);
    }
  }
}

checkColor('[白昼]', docLight, kitLight, hostLight);
checkColor('[夜间]', docDark, kitDark, hostDark);

for (const [name, value] of Object.entries(docRest)) {
  if (kitLight[name] !== undefined && kitLight[name] !== value) {
    errors.push(`[基础] ${name}：kit.css 是 ${kitLight[name]}，文档写 ${value}`);
  }
}

/* 两个 css 重叠色彩令牌值必须一致 */
for (const name of Object.keys(kitLight)) {
  if (hostLight[name] !== undefined && hostLight[name] !== kitLight[name]) {
    errors.push(`[交叉] ${name}：kit.css=${kitLight[name]}，host tokens.css=${hostLight[name]}`);
  }
  if (hostDark[name] !== undefined && kitDark[name] !== undefined && hostDark[name] !== kitDark[name]) {
    errors.push(`[交叉/夜间] ${name}：kit.css=${kitDark[name]}，host=${hostDark[name]}`);
  }
}

/* 宿主没定义但 kit 有的令牌：信息提示，不算错误 */
const kitOnly = Object.keys(kitLight).filter((n) => hostLight[n] === undefined);
if (kitOnly.length) {
  warnings.push('宿主 tokens.css 未定义（仅课件层使用）：' + kitOnly.join(', '));
}

console.log('文档白昼令牌 ' + Object.keys(docLight).length + ' 个，夜间 ' + Object.keys(docDark).length + ' 个，其余 ' + Object.keys(docRest).length + ' 个');
for (const w of warnings) console.log('提示：' + w);

if (errors.length) {
  console.error('\n发现 ' + errors.length + ' 处不一致：');
  for (const e of errors) console.error('  ✗ ' + e);
  process.exit(1);
}
console.log('✓ 令牌一致');
