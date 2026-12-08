#!/usr/bin/env node
/**
 * check-boot-tokens.mjs —— 首屏加载页的令牌镜像守卫
 *
 * 首屏加载页（index.html 的 `.boot`）必须在内联 <style> 里自带颜色，因为外部
 * tokens.css 还没下载完；而"用 var(--x, 字面量) 兜底"等于把硬编码塞进回退值，
 * 那正是「先白后黑」的来源。所以只能镜像。
 *
 * 有镜像就有漂移：改了 tokens.css 忘了改 index.html，首屏配色就错了。
 * 这个脚本在构建期把两边逐个比对，不一致直接让 build 失败。
 *
 * 用法：node scripts/check-boot-tokens.mjs   （已串进 npm run build / check）
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

const TOKENS_CSS = resolve(ROOT, 'src/styles/tokens.css');
const INDEX_HTML = resolve(ROOT, 'index.html');

/** boot 变量 → tokens.css 里的权威令牌 */
const MAP = {
  '--boot-bg': '--bg-main',
  '--boot-text': '--text',
  '--boot-dim': '--text-dim',
  '--boot-track': '--hover',
  '--boot-accent': '--accent',
  '--boot-on-accent': '--accent-fg',
};

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (err) {
    fail(`读不到 ${file}：${err.message}`);
    return '';
  }
}

function fail(message) {
  console.error(`\n[boot-tokens] ✗ ${message}\n`);
  process.exit(1);
}

/** 用正则定位某个选择器的第一个声明块；找不到返回 null */
function blockOf(css, selectorRe) {
  const hit = selectorRe.exec(css);
  if (!hit) return null;
  const open = css.indexOf('{', hit.index);
  if (open < 0) return null;
  const close = css.indexOf('}', open);
  if (close < 0) return null;
  return css.slice(open + 1, close);
}

/** 抽出 `--name: value;` 形式的自定义属性 */
function varsOf(blockText) {
  const out = {};
  if (!blockText) return out;
  const clean = blockText.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    out[m[1]] = normalize(m[2]);
  }
  return out;
}

function normalize(value) {
  return String(value).trim().replace(/\s+/g, ' ').toLowerCase();
}

const tokensCss = readText(TOKENS_CSS);
const indexHtml = readText(INDEX_HTML);

const tokensLight = varsOf(blockOf(tokensCss, /:root\s*\{/));
const tokensDark = varsOf(blockOf(tokensCss, /:root\[data-theme=["']dark["']\]\s*\{/));
const bootLight = varsOf(blockOf(indexHtml, /:root\s*\{/));
const bootDark = varsOf(blockOf(indexHtml, /html\[data-theme=["']dark["']\]\s*\{/));

if (Object.keys(tokensLight).length === 0) fail('tokens.css 里没解析到白昼令牌块（:root { … }）');
if (Object.keys(tokensDark).length === 0) fail('tokens.css 里没解析到夜间令牌块（:root[data-theme="dark"] { … }）');
if (Object.keys(bootLight).length === 0) fail('index.html 里没解析到 --boot-* 白昼镜像块（:root { … }）');
if (Object.keys(bootDark).length === 0) fail('index.html 里没解析到 --boot-* 夜间镜像块（html[data-theme="dark"] { … }）');

const problems = [];

for (const [bootVar, tokenVar] of Object.entries(MAP)) {
  push(problems, '白昼', bootVar, bootLight[bootVar], tokensLight[tokenVar], tokenVar);
  push(problems, '夜间', bootVar, bootDark[bootVar], tokensDark[tokenVar], tokenVar);
}

function push(list, theme, bootVar, got, want, tokenVar) {
  if (want === undefined) {
    list.push(`${theme}：tokens.css 里没有 ${tokenVar}（index.html 的 ${bootVar} 无权威来源可比）`);
    return;
  }
  if (got === undefined) {
    list.push(`${theme}：index.html 缺少 ${bootVar}（应镜像 tokens.css 的 ${tokenVar} = ${want}）`);
    return;
  }
  if (got !== want) {
    list.push(`${theme}：${bootVar} = ${got}，但 tokens.css 的 ${tokenVar} = ${want}`);
  }
}

/* 反向检查：index.html 里不该出现 MAP 之外的 --boot-*，避免加了镜像却忘了登记 */
const known = new Set(Object.keys(MAP));
for (const theme of ['light', 'dark']) {
  const table = theme === 'light' ? bootLight : bootDark;
  const label = theme === 'light' ? '白昼' : '夜间';
  for (const name of Object.keys(table)) {
    if (!known.has(name)) {
      problems.push(`${label}：index.html 多出了未登记的镜像 ${name}，请同步更新 scripts/check-boot-tokens.mjs 的 MAP`);
    }
  }
}

if (problems.length > 0) {
  fail(
    '首屏令牌镜像与 tokens.css 不一致（改令牌必须同步 index.html 的内联镜像）：\n  - ' +
      problems.join('\n  - ')
  );
}

console.log(`[boot-tokens] ✓ ${Object.keys(MAP).length} 个首屏令牌镜像与 tokens.css 一致（白昼 + 夜间）`);
