#!/usr/bin/env node
/**
 * scripts/precompress.mjs —— 为 dist/ 全量生成预压缩副本（.gz / .br）
 *
 * 为什么要有这一步：
 *   部署目标是 1 核 1G、1 Mbps 出口的单机。实时 gzip 会为每个请求消耗 CPU，
 *   1 核机器上足以把 QPS 打到个位数；改成构建期预压缩 + 服务器 `gzip_static`，
 *   请求时只是把已存在的 .gz 文件发出去，零压缩开销。
 *
 * 产物约定（服务器按此查找）：
 *   f.js  →  f.js.gz  +  f.js.br        （brotli 优先，浏览器不支持时回落 gzip）
 *   f.html → f.html.gz + f.html.br
 *   f.glb →  f.glb.gz                   （二进制，只做 gzip）
 *
 * 体积取舍（实测）：
 *   - computer.glb 6.03 MB → gz 1.12 MB（18.6%，省 4.9 MB）—— 必须压
 *   - 入口 JS 293 KB → gz 97 KB / br 73.5 KB
 *   - PNG/JPG/WebP/woff2/mp4 不再压（本身已压缩，压了反而略大）
 *
 * brotli 只对小文本用 quality 11：q11 对 6 MB 二进制要几分钟，不能进构建。
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(process.cwd(), 'dist');

/** 已经是压缩格式，再压一遍没有收益 */
const SKIP_EXT = new Set([
  '.gz', '.br', '.zip', '.7z',
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.avif', '.bmp',
  '.woff', '.woff2', '.mp4', '.webm', '.mp3', '.pdf',
]);

/** 值得额外产出一份 brotli 的文本资源 */
const BROTLI_EXT = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.map', '.xml']);

const MIN_BYTES = 256;                 // 太小的文件多存一份不划算
const BROTLI_MAX_BYTES = 512 * 1024;   // brotli q11 的体积/耗时拐点
const GZIP_MIN_GAIN = 0.98;            // 压不到 2% 就不写

function walk(dir, out) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
}

/** 目标比源新则视为已处理，支持重复执行 */
function fresh(target, srcMtime) {
  try {
    return fs.statSync(target).mtimeMs >= srcMtime;
  } catch (e) {
    return false;
  }
}

function main() {
  if (!fs.existsSync(ROOT)) {
    console.error('[precompress] 找不到 dist/，请先执行 vite build');
    process.exit(1);
  }

  const files = [];
  walk(ROOT, files);

  const stat = { gz: 0, br: 0, skipped: 0, unchanged: 0, failed: 0, srcBytes: 0, gzBytes: 0, brBytes: 0 };
  const started = Date.now();

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (SKIP_EXT.has(ext)) { stat.skipped += 1; continue; }

    const { size, mtimeMs } = fs.statSync(file);
    if (size < MIN_BYTES) { stat.skipped += 1; continue; }

    const gzPath = file + '.gz';
    const brPath = file + '.br';
    const wantBr = BROTLI_EXT.has(ext) && size <= BROTLI_MAX_BYTES;

    if (fresh(gzPath, mtimeMs) && (!wantBr || fresh(brPath, mtimeMs))) {
      stat.unchanged += 1;
      continue;
    }

    let buf;
    try {
      buf = fs.readFileSync(file);
    } catch (e) {
      console.warn('[precompress] 读取失败，跳过：' + path.relative(ROOT, file));
      stat.failed += 1;
      continue;
    }

    stat.srcBytes += size;

    // gzip：全量可压缩文件
    try {
      const gz = zlib.gzipSync(buf, { level: 9 });
      if (gz.length < size * GZIP_MIN_GAIN) {
        fs.writeFileSync(gzPath, gz);
        stat.gz += 1;
        stat.gzBytes += gz.length;
      } else {
        stat.skipped += 1;
      }
    } catch (e) {
      console.warn('[precompress] gzip 失败：' + path.relative(ROOT, file) + ' — ' + e.message);
      stat.failed += 1;
      continue;
    }

    // brotli：只给小文本，质量 11
    if (wantBr) {
      try {
        const br = zlib.brotliCompressSync(buf, {
          params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
            [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length,
          },
        });
        fs.writeFileSync(brPath, br);
        stat.br += 1;
        stat.brBytes += br.length;
      } catch (e) {
        console.warn('[precompress] brotli 失败：' + path.relative(ROOT, file) + ' — ' + e.message);
        stat.failed += 1;
      }
    }
  }

  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  console.log(
    '[precompress] 完成 ' + (Date.now() - started) + 'ms | ' +
    'gz ' + stat.gz + ' 个（' + kb(stat.gzBytes) + '）| ' +
    'br ' + stat.br + ' 个（' + kb(stat.brBytes) + '）| ' +
    '已最新 ' + stat.unchanged + ' | 跳过 ' + stat.skipped + ' | 失败 ' + stat.failed
  );
  if (stat.failed > 0) process.exitCode = 1;
}

main();
