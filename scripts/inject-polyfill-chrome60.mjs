#!/usr/bin/env node
/**
 * scripts/inject-polyfill-chrome60.mjs
 *
 * 给 resources/ 下每个课件页挂上 Chrome 60 运行时垫片的 **loader**。
 *
 * 为什么是 loader 而不是 `<script nomodule>`：
 *   `nomodule` 只区分「支不支持 <script type="module">」（Chrome 61 起），
 *   而垫片里那些 API 的缺失区间一直延伸到 Chrome 92（`Array.at`）。
 *   结果 61–79 认 nomodule、却仍然缺 Object.fromEntries(73) / ResizeObserver(64)，
 *   垫片被跳过 → `hardware.js` 这种没守卫的代码直接 TypeError（实测）。
 *   loader 改成「真缺 API 才同步拉垫片」：兼容区间对得上，现代浏览器也只多几百字节。
 *
 * 插在哪：紧跟 theme-boot.js 之后（那是每个课件页最早执行的脚本）；没有它则插在 </head> 之前。
 *   垫片必须先于课件自己的脚本执行 —— 那些脚本可能一上来就调 Object.fromEntries / ResizeObserver。
 *
 * 幂等：已有 loader 或垫片引用就跳过，可反复运行。
 *
 * 用法：node scripts/inject-polyfill-chrome60.mjs [--dry]
 */

import fs from 'node:fs';
import path from 'node:path';

const DRY = process.argv.includes('--dry');
const ROOT = path.resolve(process.cwd(), 'resources');
const TAG =
  '<!-- Chrome 60 运行时垫片：loader 只在真缺 API 时同步插入，现代浏览器只花几百字节 -->\n' +
  '<script src="../../_shared/polyfill-chrome60-loader.js"></script>';

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_shared') continue;
      walk(full, out);
    } else if (entry.name === 'index.html') {
      out.push(full);
    }
  }
  return out;
}

const files = walk(ROOT, []);
const report = { inserted: 0, skipped: 0, fallback: 0, warned: [] };

for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  const html = fs.readFileSync(file, 'utf8');

  if (html.indexOf('polyfill-chrome60-loader.js') !== -1 || html.indexOf('polyfill-chrome60.js') !== -1) {
    report.skipped += 1;
    continue;
  }

  const indent = '  ';
  let next = '';
  let mode = '';

  const themeBoot = /^([ \t]*)<script[^>]*\bsrc\s*=\s*["'][^"']*theme-boot\.js["'][^>]*>\s*<\/script>[ \t]*$/m;
  const m = themeBoot.exec(html);
  if (m) {
    next = html.replace(themeBoot, (line) => line + '\n' + m[1] + TAG.replace(/\n/g, '\n' + m[1]));
    mode = 'after-theme-boot';
  } else if (/<\/head>/i.test(html)) {
    /* 单行压缩 HTML（如 CyberChef）的 </head> 不在行首，所以这一支不强制行首匹配；
       无缩进时就内联插在一行里，保持原文件的单行形态。 */
    next = html.replace(/([ \t]*)<\/head>/i, (whole, pad) => {
      if (!pad) return TAG.replace(/\n/g, '') + '</head>';
      const block = TAG.split('\n').map((one) => pad + one).join('\n');
      return '\n' + block + '\n' + pad + '</head>';
    });
    mode = 'before-head-end';
    report.fallback += 1;
  }

  /* 没真的改变就绝不写盘 —— 上一版就是靠“意图”计数，把没有生效的当成已插入。 */
  if (!next || next === html) {
    report.warned.push(rel + '（匹配到 </head> 但文本未变化，跳过不写盘）');
    continue;
  }

  void indent;
  if (!DRY) fs.writeFileSync(file, next);
  report.inserted += 1;
  if (mode === 'before-head-end') report.warned.push(rel + ' → ' + mode);
}

console.log('');
console.log('Chrome 60 垫片注入' + (DRY ? '（预演，未写盘）' : ''));
console.log('-'.repeat(80));
console.log('课件页总数：' + files.length);
console.log('已插入：' + report.inserted + '  已存在跳过：' + report.skipped + '  （其中走 </head> 兜底：' + report.fallback + '）');
for (const w of report.warned.slice(0, 20)) console.log('  · ' + w);
