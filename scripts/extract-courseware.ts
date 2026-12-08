/**
 * 把官网上的课件扒到本地：原始 HTML 存档 +（可选）外链 css/js 一并落地 + base64 图片抽出。
 *
 * 用法：
 *   bun scripts/extract-courseware.ts <slug> [目标目录]
 *   bun scripts/extract-courseware.ts <slug> [目标目录] --with-assets
 *
 * 产物（单文件模式，默认）：
 *   .cache/originals/<slug>.html      原始 HTML（唯一回滚底本，不进交付）
 *   .cache/inspect/<slug>.plain.html  图片换成 @@IMGn@@ 占位的副本，便于按章节拆页
 *   <目标目录>/assets/img/<slug>-NN.<ext>   抽出的图片
 *
 * 产物（--with-assets，多文件课件用）：
 *   .cache/originals/<slug>/index.html       原始 HTML
 *   .cache/originals/<slug>/<原相对路径>      原样保留目录结构的 css / js / 模型等资源
 *   .cache/originals/<slug>/_manifest.json   抓取清单（路径 + 字节数 + content-type）
 *
 * 为什么不用 web 工具抓：官网 computerhistory 单文件 4 MB，超过抓取器的正文上限；
 * 而且需要二进制级保真（图片是 webp/jpeg 的 base64、模型是 glb）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://cmd.goodstudy.fun';

const argv = process.argv.slice(2);
const withAssets = argv.indexOf('--with-assets') >= 0;
const positional = argv.filter((a) => a !== '--with-assets');

const slug = positional[0];
const targetDir = positional[1] || '';

if (!slug) {
  console.error('用法：bun scripts/extract-courseware.ts <slug> [目标目录] [--with-assets]');
  process.exit(1);
}

const originalsDir = path.resolve('.cache/originals');
const inspectDir = path.resolve('.cache/inspect');
fs.mkdirSync(originalsDir, { recursive: true });
fs.mkdirSync(inspectDir, { recursive: true });

/** 把 HTML 里出现的本地相对引用挑出来（css / js / 图片 / 字体 / 模型） */
function collectRefs(text: string): string[] {
  const out: string[] = [];
  const push = (raw: string) => {
    if (!raw) return;
    const value = raw.trim();
    if (!value) return;
    if (value.indexOf('data:') === 0) return;
    if (value.indexOf('http://') === 0 || value.indexOf('https://') === 0) return;
    if (value.indexOf('//') === 0) return;
    if (value.charAt(0) === '#') return;
    // 去掉 query / hash，只留路径
    const clean = value.split('?')[0].split('#')[0];
    if (!clean) return;
    if (out.indexOf(clean) >= 0) return;
    out.push(clean);
  };

  const patterns = [
    /<link[^>]*href=["']([^"']+)["']/gi,
    /<script[^>]*src=["']([^"']+)["']/gi,
    /<img[^>]*src=["']([^"']+)["']/gi,
    /<source[^>]*src=["']([^"']+)["']/gi,
    /<video[^>]*src=["']([^"']+)["']/gi,
    /url\(["']?([^"')]+)["']?\)/gi,
    /["'`]([^"'`\s]+\.(?:css|js|mjs|json|png|jpg|jpeg|webp|gif|svg|woff2?|ttf|glb|gltf|bin|wasm|mp3|ogg|wav))["'`]/gi,
  ];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) push(match[1]);
  }
  return out;
}

/** 相对路径归一化（防止 ../ 逃出目录） */
function safeJoin(root: string, rel: string): string | null {
  const joined = path.resolve(root, rel);
  const normalizedRoot = path.resolve(root);
  if (joined !== normalizedRoot && joined.indexOf(normalizedRoot + path.sep) !== 0) return null;
  return joined;
}

console.log('抓取 ' + ORIGIN + '/' + slug + '/' + (withAssets ? '（含外链资源）' : '') + ' ……');
const response = await fetch(ORIGIN + '/' + slug + '/');
if (!response.ok) {
  console.error('抓取失败：HTTP ' + response.status);
  process.exit(1);
}
const html = await response.text();

const manifest: Array<{ path: string; bytes: number; type: string | null }> = [];

if (withAssets) {
  const bundleDir = path.join(originalsDir, slug);
  fs.mkdirSync(bundleDir, { recursive: true });
  fs.writeFileSync(path.join(bundleDir, 'index.html'), html, 'utf8');
  manifest.push({ path: 'index.html', bytes: Buffer.byteLength(html, 'utf8'), type: 'text/html' });
  console.log('原始 HTML ' + html.length + ' 字符 → .cache/originals/' + slug + '/index.html');

  const queue = collectRefs(html);
  const done: string[] = [];
  let failed = 0;

  while (queue.length > 0) {
    const rel = queue.shift() as string;
    if (done.indexOf(rel) >= 0) continue;
    done.push(rel);

    const dest = safeJoin(bundleDir, rel);
    if (!dest) {
      console.warn('  跳过越界路径 ' + rel);
      continue;
    }

    const url = ORIGIN + '/' + slug + '/' + rel.split('\\').join('/');
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn('  ' + rel + ' → HTTP ' + res.status + '（跳过）');
        failed += 1;
        continue;
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buffer);
      manifest.push({ path: rel, bytes: buffer.length, type: res.headers.get('content-type') });
      console.log('  ' + rel + '  ' + Math.round(buffer.length / 1024) + ' KB');

      /* 一层递归：下载到的 css/js 里可能还有相对引用（字体、模块、模型） */
      const isText = /\.(css|js|mjs|json|html)$/i.test(rel);
      if (isText) {
        const text = buffer.toString('utf8');
        const refs = collectRefs(text);
        for (const child of refs) {
          if (done.indexOf(child) >= 0) continue;
          /* 只跟同目录或子目录的相对引用，避免把 app.js 里的无关字符串当资源 */
          const dir = path.dirname(rel);
          const childPath = dir === '.' ? child : path.join(dir, child);
          const normalized = path.normalize(childPath).split('\\').join('/');
          if (normalized.indexOf('..') === 0) continue;
          if (done.indexOf(normalized) >= 0) continue;
          if (queue.indexOf(normalized) >= 0) continue;
          const ext = path.extname(normalized).toLowerCase();
          if (['.css', '.js', '.mjs', '.glb', '.gltf', '.bin', '.json', '.woff', '.woff2'].indexOf(ext) < 0) continue;
          queue.push(normalized);
        }
      }
    } catch (error) {
      console.warn('  ' + rel + ' 抓取异常：' + (error instanceof Error ? error.message : String(error)));
      failed += 1;
    }
  }

  fs.writeFileSync(path.join(bundleDir, '_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  const totalBytes = manifest.reduce((sum, item) => sum + item.bytes, 0);
  console.log('共 ' + manifest.length + ' 个文件，' + Math.round(totalBytes / 1024) + ' KB，失败 ' + failed + ' 个');
  console.log('存档目录 .cache/originals/' + slug + '/');
} else {
  fs.writeFileSync(path.join(originalsDir, slug + '.html'), html, 'utf8');
  console.log('原始 HTML ' + html.length + ' 字符 → .cache/originals/' + slug + '.html');
}

/* ---------- 图片抽出（base64 → 独立文件），两种模式共用 ---------- */
const imgDir = targetDir ? path.join(targetDir, 'assets', 'img') : '';
if (imgDir) fs.mkdirSync(imgDir, { recursive: true });

let index = 0;
const images: Array<{ slot: string; mime: string; bytes: number }> = [];

const plain = html.replace(
  /data:image\/([a-zA-Z]+);base64,([A-Za-z0-9+/=\s]+)/g,
  (_match: string, mime: string, base64: string) => {
    index += 1;
    const buffer = Buffer.from(String(base64).replace(/\s+/g, ''), 'base64');
    const ext = mime === 'jpeg' ? 'jpg' : mime;
    const name = slug + '-' + String(index).padStart(2, '0') + '.' + ext;

    if (imgDir) fs.writeFileSync(path.join(imgDir, name), buffer);

    const slot = '@@IMG' + index + '@@';
    images.push({ slot, mime, bytes: buffer.length });
    return slot;
  }
);

fs.writeFileSync(path.join(inspectDir, slug + '.plain.html'), plain, 'utf8');

console.log('抽出图片 ' + images.length + ' 张，共 ' + Math.round(images.reduce((s, i) => s + i.bytes, 0) / 1024) + ' KB');
if (imgDir) console.log('图片目录 ' + imgDir);
console.log('无图副本 ' + plain.length + ' 字符 → .cache/inspect/' + slug + '.plain.html');
if (images.length > 0) console.log('提示：占位符 @@IMGn@@ 与图片编号一一对应，拆页时替换成 assets/img/<name>');
