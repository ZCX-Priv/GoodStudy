/**
 * 生成两份图标数据（同一份 lucide 来源，两个用途）：
 *
 *   1. resources/_shared/icon-fallback.js
 *      完整 <svg> 字符串，课件在「宿主图标桥不可用」（例如直接双击打开 file://）
 *      时由 courseware-kit.js 动态注入。
 *   2. src/lib/icon-svg.ts
 *      只含 <svg> 内部标记，宿主 React 组件与 window.HostIcons 共用；
 *      宿主包里因此不需要 lucide-react，也不需要 react-dom/server。
 *
 * 用法：
 *   bun scripts/build-icon-fallbacks.ts            # 生成两份产物
 *   bun scripts/build-icon-fallbacks.ts --dry-run  # 只打印统计，不写文件
 *
 * 新增图标：在 src/lib/icons.tsx 的 ICON_NAMES 里加一行，然后重跑本脚本。
 * 规则见 docs/03-components.md §20。
 */
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as Lucide from 'lucide-react';

const FALLBACK_JS = path.resolve('resources/_shared/icon-fallback.js');
const ICON_SVG = path.resolve('src/lib/icon-svg.ts');
const BACKUP_DIR = path.resolve('.cache/backup');
const ICONS_TSX = path.resolve('src/lib/icons.tsx');

/* 图标名单直接读 src/lib/icons.tsx 的 ICON_NAMES（唯一事实源）——
   这样「白名单里有、数据文件里没有」的缺口不可能再出现。 */
function readWhitelist(): string[] {
  const src = fs.readFileSync(ICONS_TSX, 'utf8');
  const start = src.indexOf('export const ICON_NAMES');
  if (start < 0) {
    console.error('在 ' + ICONS_TSX + ' 里找不到 `export const ICON_NAMES`，中止');
    process.exit(1);
  }
  const end = src.indexOf('];', start);
  if (end < 0) {
    console.error('ICON_NAMES 数组没有正常闭合（缺 `];`），中止');
    process.exit(1);
  }
  /* 只认单引号里的标识符：注释里的中文、emoji、路径都不会被误收 */
  const block = src.slice(start, end);
  const names: string[] = [];
  const seen: Record<string, number> = {};
  const re = /'([A-Za-z0-9]+)'/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) {
    const name = m[1];
    if (seen[name]) continue;
    seen[name] = 1;
    names.push(name);
  }
  return names;
}

const ICON_NAMES = readWhitelist();
const dryRun = process.argv.indexOf('--dry-run') >= 0;

const missing: string[] = [];
const fullEntries: string[] = [];
const bodyEntries: string[] = [];

for (const name of ICON_NAMES) {
  const Cmp = (Lucide as unknown as Record<string, unknown>)[name];
  if (typeof Cmp !== 'object' && typeof Cmp !== 'function') {
    missing.push(name);
    continue;
  }
  const svg = renderToStaticMarkup(
    React.createElement(Cmp as React.ComponentType<Record<string, unknown>>, {
      size: 16,
      strokeWidth: 1.8,
      'aria-hidden': 'true',
    })
  );
  if (svg.indexOf('<svg') !== 0) {
    missing.push(name);
    continue;
  }
  const body = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  if (!body) {
    missing.push(name);
    continue;
  }
  fullEntries.push('    ' + name + ': "' + svg.split('"').join('\\"') + '",');
  bodyEntries.push('  ' + name + ': ' + JSON.stringify(body) + ',');
}

if (missing.length) {
  console.error('lucide 里找不到这些图标名：' + missing.join(', '));
  process.exit(1);
}

const fallbackSource =
  '/* 图标兜底数据（自动生成，勿手改 —— 由 scripts/build-icon-fallbacks.ts 产出）\n' +
  ' *\n' +
  ' * 为什么不放在 courseware-kit.js 里：这份数据 50 KB+，而正常从宿主打开课件时\n' +
  ' * 图标一律走 parent.HostIcons（同源 iframe 才有），根本用不到它。\n' +
  ' * 拆出来后 kit.js 首屏从 68 KB 降到 19 KB，只有「宿主图标桥不可用」（例如直接\n' +
  ' * 双击打开 file://）时才由 kit.js 动态注入本文件。\n' +
  ' *\n' +
  ' * 挂载点：window.__COURSEWARE_FALLBACK_ICONS__\n' +
  ' */\n' +
  '(function () {\n' +
  "  'use strict';\n" +
  '  window.__COURSEWARE_FALLBACK_ICONS__ = {\n' +
  fullEntries.join('\n') +
  '\n  };\n' +
  '})();\n';

const svgModule =
  '/* 自动生成，请勿手改 —— 由 scripts/build-icon-fallbacks.ts 产出。\n' +
  '   只存 <svg> 内部标记：外层 wrapper（尺寸 / 描边 / class）由 src/lib/icons.tsx 与\n' +
  '   src/lib/hostIcons.ts 各自拼，这样同一份数据能同时喂 React 组件与 innerHTML 字符串，\n' +
  '   宿主包里也就不再需要 lucide-react 与 react-dom/server。\n' +
  '   新增图标：在 src/lib/icons.tsx 的 ICON_NAMES 里加一行，然后重跑\n' +
  '   `bun scripts/build-icon-fallbacks.ts`。 */\n' +
  'export const ICON_BODY: Record<string, string> = {\n' +
  bodyEntries.join('\n') +
  '\n};\n';

const kb = (text: string): number => Math.round(Buffer.byteLength(text, 'utf8') / 1024);

console.log('图标 ' + fullEntries.length + ' 个');
console.log('resources/_shared/icon-fallback.js  ' + kb(fallbackSource) + ' KB');
console.log('src/lib/icon-svg.ts                 ' + kb(svgModule) + ' KB');

if (dryRun) {
  console.log('--dry-run：未写入');
  process.exit(0);
}

/* 无版本控制，覆盖前留一份带时间戳的底本 */
fs.mkdirSync(BACKUP_DIR, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
if (fs.existsSync(FALLBACK_JS)) {
  fs.writeFileSync(path.join(BACKUP_DIR, 'icon-fallback.js.' + stamp), fs.readFileSync(FALLBACK_JS, 'utf8'), 'utf8');
}

fs.writeFileSync(FALLBACK_JS, fallbackSource, 'utf8');
fs.writeFileSync(ICON_SVG, svgModule, 'utf8');
console.log('已写回两处（底本在 .cache/backup/）');
