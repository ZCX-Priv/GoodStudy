/**
 * 把官网「汇编语言」分类的 9 个课件扒到本地存档。
 *
 * 用法：
 *   bun scripts/extract-assembly.ts
 *
 * 产物：
 *   .cache/originals/<slug>.html            原始 HTML（唯一回滚底本，不进交付）
 *   .cache/originals/8086game.<asset>       8086game 的 4 个同源外链资产
 *   .cache/inspect/<slug>.plain.html        去掉 style/script 的正文副本，便于按章节搬运
 *
 * 与 extract-courseware.ts 的差别：本批 8 页是内联单文件，只有 8086game 有外链
 * css/js，所以额外按 <link>/<script src> 把同源资产落下（跨域字体链接直接跳过）。
 *
 * 幂等：可重复运行，覆盖同名文件。
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://cmd.goodstudy.fun';

/** 9 个课件：slug 与官网路径一致（= item.json 目录名） */
const SLUGS = [
  'memlayoutdrag',
  'memlayout',
  '8086-basics',
  '8086-to-x86',
  '8086-to-x64',
  '8086game',
  '8086functioncall',
  'x32functioncall',
  'memory',
];

const originalsDir = path.resolve('.cache/originals');
const inspectDir = path.resolve('.cache/inspect');
fs.mkdirSync(originalsDir, { recursive: true });
fs.mkdirSync(inspectDir, { recursive: true });

/** 只在存档里保留正文结构：去掉 style/script 内容，避免大段脚本污染检索 */
function toPlain(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '<!-- [style 已移除] -->')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '<!-- [script 已移除] -->');
}

/**
 * 同源外链资产（css/js）→ 文件名带 slug 前缀。
 * 关键：不能只看状态码，源站对缺失资源也可能返回 200 的 HTML 页面。
 */
async function saveAssets(slug: string, html: string): Promise<string[]> {
  const refs: string[] = [];
  for (const m of html.matchAll(/<link[^>]+href=["']([^"']+)["']/gi)) refs.push(m[1]);
  for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) refs.push(m[1]);

  const saved: string[] = [];
  for (const ref of refs) {
    if (/^https?:\/\//i.test(ref) && ref.indexOf(ORIGIN) !== 0) {
      console.log('  跳过跨域资产 ' + ref);
      continue;
    }
    if (!/\.(css|js)(\?|$)/i.test(ref)) {
      console.log('  跳过非脚本资产 ' + ref);
      continue;
    }
    const url = ref.indexOf('http') === 0 ? ref : ORIGIN + '/' + slug + '/' + ref.replace(/^\.\//, '');
    const ext = path.extname(new URL(url).pathname) || '.txt';
    const base = path.basename(new URL(url).pathname, ext);
    const outName = slug + '.' + base + ext;

    const resp = await fetch(url);
    const ctype = (resp.headers.get('content-type') || '').toLowerCase();
    if (!resp.ok) {
      console.error('  资产抓取失败 ' + url + '：HTTP ' + resp.status);
      continue;
    }
    if (ctype.indexOf('text/html') === 0) {
      console.error('  跳过 ' + ref + '：content-type 是 HTML（源站回退页，不是资产）');
      continue;
    }
    const body = await resp.text();
    fs.writeFileSync(path.join(originalsDir, outName), body, 'utf8');
    saved.push(outName + ' (' + body.length + ' 字符, ' + ctype + ')');
  }
  return saved;
}

let failed = 0;

for (const slug of SLUGS) {
  const url = ORIGIN + '/' + slug + '/';
  process.stdout.write('抓取 ' + url + ' …… ');
  let html = '';
  try {
    const resp = await fetch(url);
    if (!resp.ok) {
      console.error('失败：HTTP ' + resp.status);
      failed += 1;
      continue;
    }
    const ctype = (resp.headers.get('content-type') || '').toLowerCase();
    if (ctype.indexOf('text/html') < 0) {
      console.error('失败：content-type=' + ctype);
      failed += 1;
      continue;
    }
    html = await resp.text();
  } catch (err) {
    console.error('失败：' + (err instanceof Error ? err.message : String(err)));
    failed += 1;
    continue;
  }

  fs.writeFileSync(path.join(originalsDir, slug + '.html'), html, 'utf8');
  fs.writeFileSync(path.join(inspectDir, slug + '.plain.html'), toPlain(html), 'utf8');
  console.log(html.length + ' 字符');

  const assets = await saveAssets(slug, html);
  for (const a of assets) console.log('  资产 → .cache/originals/' + a);
}

console.log(failed ? '\n有 ' + failed + ' 个课件抓取失败' : '\n全部完成，底本在 .cache/originals/');
process.exitCode = failed ? 1 : 0;
