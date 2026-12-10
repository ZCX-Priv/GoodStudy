#!/usr/bin/env node
/**
 * scripts/build-chrome60-legacy.mjs
 *
 * 在 `vite build` 之后跑，为 Chrome 60–79 生成第二份产物，并把 dist/index.html 改成「运行时能力探测分流」：
 *
 *   支持 `?.`（Chrome 80+）→ 装 type="module" 现代包
 *   不支持 `?.`          → 先装垫片，再装 legacy IIFE（chrome60 语法）
 *
 * 为什么用「能力探测」而不是 `nomodule`：
 *   `nomodule` 只能区分「支不支持 <script type="module">」，那是 Chrome 61 的能力；
 *   而本项目真正需要分界的语法是 `?.` / `??`，那是 Chrome 80 的能力。
 *   61–79 支持 module 却不支持 `?.`，会被 `nomodule` 误送进现代包 —— 实测 Chrome 61 上
 *   现代包解析期就死（`SyntaxError: Unexpected token {`），首屏停在 54%、跑到 57% 封顶。
 *   探测表达式放在字符串里交给 `new Function`，Chrome 60 自身照常解析这段 ES5。
 *
 *   现代浏览器：只下载 index-<hash>.js 一份，零降级
 *   61–79 / 60：只下载 垫片 + index-<hash>.legacy.js 两份，不碰现代包
 *
 * 现代产物不受任何影响：vite.config.ts 的 target 仍然是 chrome80。
 *
 * 用法：node scripts/build-chrome60-legacy.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const CWD = process.cwd();
const DIST = path.join(CWD, 'dist');
const INDEX = path.join(DIST, 'index.html');

/** 垫片在 dist 里的位置（resources 由 build/resources-plugin.ts 的 cpSync 原样拷入） */
const POLYFILL_URL = '/resources/_shared/polyfill-chrome60.js';

function fail(message) {
  console.error('');
  console.error('Chrome 60 双产物构建失败：' + message);
  process.exit(1);
}

if (!fs.existsSync(INDEX)) fail('找不到 ' + INDEX + '，请先跑 vite build');

const html = fs.readFileSync(INDEX, 'utf8');

/* 幂等：已经注入过就先剥掉，避免重复跑时脚本标签叠加 */
let cleaned = html
  .replace(/[ \t]*<script nomodule[^>]*><\/script>\r?\n?/gi, '')
  .replace(/[ \t]*<!-- Chrome 60[^>]*-->\r?\n?/gi, '');

const moduleScript = /<script\b(?=[^>]*\btype\s*=\s*["']module["'])(?=[^>]*\bsrc\s*=\s*["']([^"']+)["'])[^>]*><\/script>/i.exec(cleaned);
if (!moduleScript) fail('dist/index.html 里找不到 type="module" 的入口脚本');

const moduleUrl = moduleScript[1];
const moduleFile = path.join(DIST, moduleUrl.replace(/^\//, ''));
if (!fs.existsSync(moduleFile)) fail('入口脚本文件不存在：' + moduleFile);

const legacyUrl = moduleUrl.replace(/\.js$/, '.legacy.js');
const legacyFile = path.join(DIST, legacyUrl.replace(/^\//, ''));

console.log('');
console.log('Chrome 60 双产物构建');
console.log('-'.repeat(84));
console.log('现代产物（不动）：' + moduleUrl + '  ' + (fs.statSync(moduleFile).size / 1024).toFixed(0) + ' KB');

/* ---------- 1. 把 ESM 重打成 IIFE（target chrome60） ---------- */
try {
  esbuild.buildSync({
    entryPoints: [moduleFile],
    bundle: true,
    format: 'iife',
    target: ['chrome60'],
    outfile: legacyFile,
    charset: 'utf8',
    legalComments: 'none',
    /* 输入已经是 Vite 压缩过的产物，这里不再二次压缩：省一次处理，也避免改坏已被验证的代码 */
    minify: false,
    logLevel: 'silent',
  });
} catch (err) {
  const detail = err && err.errors ? err.errors.map((e) => '  · ' + (e.text || e.message)).join('\n') : String(err);
  fail('esbuild 无法把现代产物降级到 chrome60（常见原因：BigInt 字面量，esbuild 会直接拒绝转译）\n' + detail);
}

const legacySize = fs.statSync(legacyFile).size;

/* ---------- 2. 断言：legacy 产物里不能再有 Chrome 60 不认的语法 ---------- */
const { scanJs } = await import(pathToFileURL(path.join(CWD, 'scripts', 'check-chrome60.mjs')).href);
const hits = scanJs(fs.readFileSync(legacyFile, 'utf8'));
if (hits.length) {
  const sample = hits.slice(0, 5).map((h) => '  · ' + h.kind + ' @' + h.offset).join('\n');
  fail('legacy 产物仍含 Chrome 60 解析不了的语法：\n' + sample);
}

/* ---------- 3. 改写 dist/index.html：ES5 引导器（能力探测分流） ---------- */
const probe =
  '<script>\n' +
  '      /* 分流判据：支不支持可选链（Chrome 80 起）。\n' +
  '         不能用 nomodule —— 它只区分「支不支持 module（61 起）」，而 61–79\n' +
  '         支持 module 却不支持 ?.，会被它误送进现代包（实测卡在 57%）。 */\n' +
  '      (function () {\n' +
  '        var legacy = false;\n' +
  "        try { new Function('var o={x:1};return o?.x'); } catch (e) { legacy = true; }\n" +
  '        var head = document.head || document.documentElement;\n' +
  '        function load(src, asModule, onload) {\n' +
  "          var s = document.createElement('script');\n" +
  '          if (asModule) s.type = \'module\';\n' +
  '          s.async = false;\n' +
  '          s.src = src;\n' +
  '          if (onload) s.onload = onload;\n' +
  '          head.appendChild(s);\n' +
  '        }\n' +
  '        if (!legacy) { load(' + JSON.stringify(moduleUrl) + ', true); return; }\n' +
  '        load(' + JSON.stringify(POLYFILL_URL) + ', false, function () {\n' +
  '          load(' + JSON.stringify(legacyUrl) + ', false);\n' +
  '        });\n' +
  '      })();\n' +
  '    </script>';

const nextHtml = cleaned.replace(moduleScript[0], probe);
if (nextHtml === cleaned) fail('替换 module 标签失败（文本未变化）');

/* 反向断言：这两个东西再出现就说明分流又退回了不可靠的判据。
   只认「属性形态」的 nomodule，别把说明它的注释也算进去。 */
if (/<script[^>]*\snomodule(?:\s|=|>)/i.test(nextHtml)) fail('dist/index.html 里仍有 nomodule 属性 —— 61–79 会被误判进现代包');
if (/<script[^>]*type=["']module["'][^>]*\bsrc=/i.test(nextHtml)) fail('dist/index.html 里仍有静态 type="module" 入口标签');

fs.writeFileSync(INDEX, nextHtml);

/* ---------- 4. 确认垫片真的在 dist 里 ---------- */
const polyfillFile = path.join(DIST, POLYFILL_URL.replace(/^\//, ''));
const polyfillOk = fs.existsSync(polyfillFile);

console.log('Chrome 60–79 产物：' + legacyUrl + '  ' + (legacySize / 1024).toFixed(0) + ' KB');
console.log('运行时垫片    ：' + POLYFILL_URL + '  ' + (polyfillOk ? '已就位' : '★ 缺失（检查 resources/_shared 是否被拷进 dist）'));
console.log('语法断言      ：0 命中 ✔');
console.log('分流方式      ：new Function 探 ?. —— 现代只下现代包，61–79/60 只下垫片 + legacy');
console.log('-'.repeat(84));

if (!polyfillOk) process.exitCode = 1;
