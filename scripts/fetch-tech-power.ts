/**
 * 把「科技强国」分类的源站课件扒到本地：原始 HTML 存档 + 外链图片落地。
 *
 * 用法：
 *   bun scripts/fetch-tech-power.ts
 *
 * 产物：
 *   .cache/originals/kjqgm.html         原始 HTML（唯一回滚底本，不进交付）
 *   .cache/originals/chip.html
 *   resources/02-tech-power/<slug>/assets/img/<原文件名>   外链图片
 *
 * 为什么不复用 scripts/extract-courseware.ts：
 * 那个脚本只处理 data:image/...;base64 内联图，而这两个课件的图片是相对路径外链
 * （images/xxx.jpg），需要真的发请求下载，并校验 content-type 防止把 404 页面存成图片。
 *
 * 幂等：可重复运行，已存在的图片直接覆盖。
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://cmd.goodstudy.fun';
const CACHE = path.resolve('.cache/originals');
const RES = path.resolve('resources/02-tech-power');

interface Job {
  slug: string;
  /** 需要下载的图片文件名（相对课件目录的 images/） */
  images: string[];
}

/**
 * parade2019.jpg 在源站是 404（页面里引用了两次），按用户确认不迁移；
 * example.com/chip-manufacturing.jpg 是占位死链，同样不下载。
 */
const JOBS: Job[] = [
  {
    slug: 'kjqgm',
    images: [
      'parade2025.jpg',
      'parade2015.jpg',
      'parade2025_highlights.jpg',
      'fujian_ship.jpg',
      'electromagnetic_catapult.jpg',
      'chip_industry.jpg',
    ],
  },
  {
    slug: 'chip',
    images: ['asml.png', 'tsmc.png', 'smic.png', 'huawei.png', 'nvidia.png', 'cambricon.png'],
  },
];

fs.mkdirSync(CACHE, { recursive: true });

let okCount = 0;
const problems: string[] = [];

for (const job of JOBS) {
  /* ---------- 1. HTML 存档 ---------- */
  const pageUrl = ORIGIN + '/' + job.slug + '/';
  console.log('抓取 ' + pageUrl + ' ……');
  const pageRes = await fetch(pageUrl);
  if (!pageRes.ok) {
    problems.push(job.slug + ' HTML：HTTP ' + pageRes.status);
    continue;
  }
  const html = await pageRes.text();
  const htmlFile = path.join(CACHE, job.slug + '.html');
  fs.writeFileSync(htmlFile, html, 'utf8');
  console.log('  原始 HTML ' + html.length + ' 字符 → .cache/originals/' + job.slug + '.html');

  /* ---------- 2. 图片落地 ---------- */
  const imgDir = path.join(RES, job.slug, 'assets', 'img');
  fs.mkdirSync(imgDir, { recursive: true });

  for (const name of job.images) {
    const url = ORIGIN + '/' + job.slug + '/images/' + name;
    const res = await fetch(url);
    const ctype = (res.headers.get('content-type') || '').toLowerCase();

    /* 关键：不能只看状态码。源站对缺失图片也可能返回 200 的 HTML 页面 */
    if (!res.ok) {
      problems.push(job.slug + '/' + name + '：HTTP ' + res.status);
      console.log('  跳过 ' + name + '（HTTP ' + res.status + '）');
      continue;
    }
    if (ctype.indexOf('image/') !== 0) {
      problems.push(job.slug + '/' + name + '：content-type 是 ' + (ctype || '无') + '，不是图片');
      console.log('  跳过 ' + name + '（content-type=' + ctype + '）');
      continue;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    const file = path.join(imgDir, name);
    fs.writeFileSync(file, buf);
    okCount += 1;
    console.log('  ✓ ' + name + '  ' + Math.round(buf.length / 1024) + ' KB  [' + ctype + ']');
  }
}

console.log('\n—— 汇总 ——');
console.log('图片下载成功 ' + okCount + ' 张');
if (problems.length) {
  console.log('问题 ' + problems.length + ' 处：');
  for (const p of problems) console.log('  ✗ ' + p);
  process.exitCode = 1;
} else {
  console.log('✓ 无问题');
}
