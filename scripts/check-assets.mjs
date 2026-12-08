#!/usr/bin/env node
/**
 * 资源可达性校验：课件 HTML / JS 里引用的本地资源，必须「200 且 content-type 与扩展名一致」。
 *
 * 为什么不能只看状态码：
 *   dev 服务器对不存在的文件会 fallback 到 index.html 并返回 200。
 *   浏览器拿到的是一段 HTML，<img> 解码失败就是破图；只看 200 会完全被蒙过去。
 *   （历史事故：history.js 里 '../assets/img/' 漏改，10 张图全变成 200 的 HTML。）
 *
 * 用法：
 *   node scripts/check-assets.mjs                 # 默认 http://127.0.0.1:5173
 *   node scripts/check-assets.mjs http://127.0.0.1:5173
 *
 * 退出码：0 全部通过，1 有问题
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:5173').replace(/\/$/, '');
const ROOT = 'resources';

/** 扩展名 → 可接受的 content-type 片段 */
const MIME = {
  '.webp': ['image/webp'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.gif': ['image/gif'],
  '.svg': ['image/svg+xml'],
  '.css': ['text/css'],
  '.js': ['javascript', 'ecmascript'],
  '.mjs': ['javascript', 'ecmascript'],
  '.html': ['text/html'],
  '.json': ['application/json'],
  '.woff': ['font/woff'],
  '.woff2': ['font/woff2'],
  '.txt': ['text/plain'],
};

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** 找出有 item.json 的课件目录 */
function findItems(root) {
  const items = [];
  for (const cat of fs.readdirSync(root, { withFileTypes: true })) {
    if (!cat.isDirectory() || cat.name.startsWith('_')) continue;
    const catPath = path.join(root, cat.name);
    if (!fs.existsSync(path.join(catPath, 'category.json'))) continue;
    for (const item of fs.readdirSync(catPath, { withFileTypes: true })) {
      if (!item.isDirectory()) continue;
      const itemPath = path.join(catPath, item.name);
      if (fs.existsSync(path.join(itemPath, 'item.json'))) items.push(itemPath);
    }
  }
  return items;
}

/** 从一段文本里抽出看起来是本地资源引用的路径 */
function extractRefs(text) {
  const refs = new Set();

  /* HTML 属性 */
  for (const m of text.matchAll(/(?:src|href)="([^"]+)"/g)) refs.add(m[1]);

  /* JS 字符串里的资源路径（'assets/...' / '../assets/...'） */
  for (const m of text.matchAll(/['"]((?:\.\.\/)*assets\/[^'"]+)['"]/g)) refs.add(m[1]);

  return [...refs].filter(
    (r) =>
      r &&
      !r.startsWith('http') &&
      !r.startsWith('#') &&
      !r.startsWith('data:') &&
      !r.startsWith('mailto:') &&
      !r.startsWith('javascript:')
  );
}

/** 归一化到「相对课件根」的路径 */
function normalize(ref) {
  const clean = ref.split('#')[0].split('?')[0];
  return path.normalize(clean.split('/').join(path.sep)).split(path.sep).join('/');
}

function expectTypes(file) {
  const ext = path.extname(file).toLowerCase();
  return MIME[ext] || null;
}

const items = findItems(ROOT);
const checked = [];
const failures = [];
const skipped = [];

for (const itemDir of items) {
  const refs = new Set();

  const htmlFiles = walk(itemDir).filter((f) => f.endsWith('.html'));
  const jsFiles = walk(itemDir).filter((f) => f.endsWith('.js') || f.endsWith('.css'));

  for (const f of [...htmlFiles, ...jsFiles]) {
    const text = fs.readFileSync(f, 'utf8');
    for (const r of extractRefs(text)) refs.add(r);
  }

  const relDir = itemDir.split(path.sep).join('/');
  for (const ref of refs) {
    const rel = normalize(ref);
    if (!rel || rel.endsWith('/')) continue;

    /* 只关心资源类文件 */
    if (!expectTypes(rel)) {
      if (!/\.(html|webp|jpg|jpeg|png|svg|css|js)$/i.test(rel)) continue;
    }

    const localFile = path.join(itemDir, rel);
    const url = BASE + '/' + relDir + '/' + rel.split('/').map(encodeURIComponent).join('/');

    let res;
    try {
      res = await fetch(url);
    } catch (e) {
      failures.push({ item: relDir, ref, url, problem: '请求失败：' + String(e).slice(0, 80) });
      continue;
    }

    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    const want = expectTypes(rel) || [];
    const fileExists = fs.existsSync(localFile);
    const typeOk = want.length === 0 || want.some((w) => ctype.indexOf(w) !== -1);

    checked.push({ item: relDir, ref, status: res.status, ctype, fileExists });

    if (!fileExists) {
      failures.push({ item: relDir, ref, url, problem: '磁盘上没有这个文件（HTTP ' + res.status + '，' + (ctype || '无 content-type') + '）' });
    } else if (res.status !== 200) {
      failures.push({ item: relDir, ref, url, problem: 'HTTP ' + res.status });
    } else if (!typeOk) {
      failures.push({
        item: relDir,
        ref,
        url,
        problem: 'content-type 不符：期望 ' + want.join('/') + '，实际 ' + (ctype || '无'),
      });
    }
  }
}

/* dev server 没起时给个明确提示，而不是一堆"请求失败" */
if (checked.length === 0) {
  skipped.push('没有请求到任何资源：确认 dev server 在 ' + BASE + ' 上运行');
}

console.log('课件 ' + items.length + ' 个，检查资源引用 ' + checked.length + ' 条');
for (const s of skipped) console.log('提示：' + s);

if (failures.length) {
  console.error('\n发现 ' + failures.length + ' 处问题：');
  for (const f of failures) {
    console.error('  ✗ ' + f.item.split('/').slice(-1)[0] + ' → ' + f.ref);
    console.error('    ' + f.problem);
  }
  process.exit(1);
}

console.log('✓ 全部资源可达且类型匹配');
