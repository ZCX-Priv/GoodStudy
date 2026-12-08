/**
 * 把官网「数据分析」分类的 5 个课件扒到本地存档。
 *
 * 用法：
 *   bun scripts/extract-data-analysis.ts
 *
 * 产物：
 *   .cache/originals/<slug>.html               原始 HTML（唯一回滚底本）
 *   .cache/originals/<slug>.<asset>            外链资产（仅 dataanalysis 有）
 *   .cache/inspect/<slug>.plain.html           去掉 style/script 的正文副本，便于按章节搬运
 *
 * 与 extract-courseware.ts 的差别：本批课件没有 base64 图片，但有外链 css/js，
 * 所以除了 HTML 还要按 <link>/<script src> 把同源资产一起存下来，否则 script.js 丢了就没法对照。
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://cmd.goodstudy.fun';

/** 5 个课件：slug 与官网路径一致（= item.json 里的 url 段） */
const SLUGS = ['structuredataintro', 'datajoin', 'datajoinprac', 'dataanalysis', 'vlookup'];

const originalsDir = path.resolve('.cache/originals');
const inspectDir = path.resolve('.cache/inspect');
fs.mkdirSync(originalsDir, { recursive: true });
fs.mkdirSync(inspectDir, { recursive: true });

/** 只在存档里保留正文结构：去掉 style/script 内容，避免 161 KB 脚本污染检索 */
function toPlain(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '<!-- [style 已移除] -->')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '<!-- [script 已移除] -->');
}

/** 同源外链资产（css/js）→ 文件名带 slug 前缀，避免 dataanalysis 与 vlookup 撞名 */
async function saveAssets(slug: string, html: string): Promise<string[]> {
  const refs: string[] = [];
  for (const m of html.matchAll(/<link[^>]+href=["']([^"']+)["']/gi)) refs.push(m[1]);
  for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) refs.push(m[1]);

  const saved: string[] = [];
  for (const ref of refs) {
    /* 跨域 CDN 不存档：本次迁移会直接删掉它，不需要底本 */
    if (/^https?:\/\//i.test(ref) && ref.indexOf(ORIGIN) !== 0) {
      console.log('  跳过跨域资产 ' + ref);
      continue;
    }
    const url = ref.indexOf('http') === 0 ? ref : ORIGIN + '/' + slug + '/' + ref.replace(/^\.\//, '');
    const ext = path.extname(new URL(url).pathname) || '.txt';
    const base = path.basename(new URL(url).pathname, ext);
    const outName = slug + '.' + base + ext;
    const resp = await fetch(url);
    if (!resp.ok) {
      console.error('  资产抓取失败 ' + url + '：HTTP ' + resp.status);
      continue;
    }
    const body = await resp.text();
    fs.writeFileSync(path.join(originalsDir, outName), body, 'utf8');
    saved.push(outName + ' (' + body.length + ' 字符)');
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
