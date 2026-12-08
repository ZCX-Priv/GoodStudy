/**
 * CSS 收尾清理（在 restyle-css.ts 之后再跑一遍，处理"值里带色"的漏网之鱼）。
 *
 * 处理两类问题：
 *   1. 彩色阴影：box-shadow / text-shadow 里带色相的 rgba 或 hex —— docs/01 §11 明令禁止，
 *      统一换成 --shadow-1（阴影只表达抬起，不表达颜色）。
 *   2. 残留的 :root 变量定义：原课件的变量在 @media 等嵌套块里没被变量映射清掉，
 *      会让设计令牌被覆盖（典型后果：切主题时颜色不跟着变）。
 *
 * 用法：bun scripts/postprocess-css.ts <css 文件> [...更多文件]
 */
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('用法：bun scripts/postprocess-css.ts <css 文件...>');
  process.exit(1);
}

/** 判断一个颜色是否"有彩色"（通道差异大） */
function isColorful(raw: string): boolean {
  const m = raw.match(/rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)/i);
  if (m) {
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max - min > 24;
  }
  if (raw.charAt(0) === '#') {
    let h = raw.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    if ([r, g, b].some((v) => Number.isNaN(v))) return false;
    return Math.max(r, g, b) - Math.min(r, g, b) > 24;
  }
  return false;
}

const report: string[] = [];
let totalShadow = 0;
let totalRoot = 0;

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.warn('跳过不存在的文件 ' + file);
    continue;
  }
  let css = fs.readFileSync(file, 'utf8');
  const before = css.length;

  /* 1) 彩色阴影 → --shadow-1 / none */
  css = css.replace(/(box-shadow|text-shadow)\s*:\s*([^;}]+)/gi, (match, prop: string, value: string) => {
    const colors = value.match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/g) || [];
    if (!colors.some(isColorful)) return match;
    totalShadow += 1;
    const lower = prop.toLowerCase();
    if (lower === 'text-shadow') return 'text-shadow:none';
    /* 只保留"零偏移"的描边阴影（0 0 0 Npx）也算可用，其余统一回落 */
    return 'box-shadow:var(--shadow-1)';
  });

  /* 2) 残留 :root 变量定义（含硬编码色值的）——整行或行内删掉，令牌由 kit 提供 */
  css = css.replace(/(^|\n)(\s*)--[a-z0-9-]+\s*:\s*[^;]*#[0-9a-fA-F]{3,8}[^;]*;/g, (_match, lead) => {
    totalRoot += 1;
    return lead;
  });
  css = css.replace(/--[a-z0-9-]+\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\s*;/g, () => {
    totalRoot += 1;
    return '';
  });
  /* 变量搬走后留下的空 :root 块 */
  css = css.replace(/[^{}]*:root\s*\{\s*\}/g, '');
  css = css.replace(/\n{3,}/g, '\n\n');

  fs.writeFileSync(file, css, 'utf8');
  report.push(file + '：' + before + ' → ' + css.length + ' 字节');
}

console.log('彩色阴影处理 ' + totalShadow + ' 处 / 残留 :root 变量删掉 ' + totalRoot + ' 行');
for (const line of report) console.log('  ' + line);
