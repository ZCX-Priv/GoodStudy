/**
 * 把拆开的章节页合并回单 HTML。
 *
 * 输入：resources/<分类>/<课件>/pages/*.html（上一轮拆出来的 24 页）
 * 输出：resources/<分类>/<课件>/index.html（一个文件，内含全部 section.cw-chapter）
 *
 * 为什么不手工拼：24 页正文是上一轮已统一的成果，脚本搬运能保证不丢内容、不引入改写。
 * 用法：bun scripts/merge-courseware-pages.ts
 */
import fs from 'node:fs';
import path from 'node:path';

interface Node2 {
  slug: string;
  name: string;
  entry?: string;
  children?: Node2[];
}

interface Job {
  dir: string;
  slug: string;
  css: string;
  js: string;
  /** 已经是单页的课件：只补章节包裹，不读 pages/ */
  singlePage?: boolean;
  /** 单页课件的章节名与 id */
  singleTitle?: string;
  singleDesc?: string;
  singleAnchor?: string;
}

const JOBS: Job[] = [
  {
    dir: 'resources/01-computer-basics/computerhistory',
    slug: 'computerhistory',
    css: 'history.css',
    js: 'history.js',
  },
  {
    dir: 'resources/01-computer-basics/computer_components',
    slug: 'computer_components',
    css: 'components.css',
    js: 'components.js',
  },
  {
    dir: 'resources/01-computer-basics/computer_components_sorting',
    slug: 'computer_components_sorting',
    css: 'sorting.css',
    js: 'sorting.js',
    singlePage: true,
    singleTitle: '拖拽重建整机结构',
    singleDesc: '把左侧模块拖到右侧操作区，形成计算机组成的层次结构。',
    singleAnchor: 'practice',
  },
];

function flatten(nodes: Node2[] | undefined, out: Node2[] = []): Node2[] {
  if (!nodes) return out;
  for (const n of nodes) {
    if (n.entry) out.push(n);
    if (n.children) flatten(n.children, out);
  }
  return out;
}

function pick(re: RegExp, html: string): string {
  const m = html.match(re);
  return m ? m[1].trim() : '';
}

/**
 * 把指向 ../assets 的相对路径改回 assets。
 * 合并后页面从 pages/ 移到课件根，上跳一层就错了。
 * 注意：**HTML 属性与 JS 字符串常量都要改**——上次只改了 HTML，
 * history.js 里的 var IMG = '../assets/img/' 漏掉，导致 10 张动态图 404（还表现为 200 的 HTML）。
 */
function fixPaths(text: string): string {
  return text
    .split('src="../assets/').join('src="assets/')
    .split('href="../assets/').join('href="assets/')
    .split("'../assets/").join("'assets/")
    .split('"../assets/').join('"assets/');
}

/** JS 里的路径常量单独兜一道：assets/js/*.js 也要跟着页面搬家 */
function fixJsAssetPaths(file: string): boolean {
  if (!fs.existsSync(file)) return false;
  const src = fs.readFileSync(file, 'utf8');
  const next = src
    .split("'../assets/").join("'assets/")
    .split('"../assets/').join('"assets/');
  if (next === src) return false;
  fs.writeFileSync(file, next, 'utf8');
  return true;
}

function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : pad + line.trimStart()))
    .join('\n');
}

function readJson(file: string): any {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const report: string[] = [];

for (const job of JOBS) {
  const itemPath = path.join(job.dir, 'item.json');
  const item = readJson(itemPath);

  /* 幂等：已经合并过（pages 不在）且 index.html 已是章节版，直接跳过 */
  const pagesDir = path.join(job.dir, 'pages');
  const indexPath = path.join(job.dir, 'index.html');
  const alreadyMerged =
    fs.existsSync(indexPath) && fs.readFileSync(indexPath, 'utf8').indexOf('class="cw-chapter"') !== -1;
  if (!fs.existsSync(pagesDir) && alreadyMerged) {
    report.push(job.slug + ': 已是单文件版，跳过');
    continue;
  }

  /* ---------- 1. 收集章节 ---------- */
  const chapters: Array<{ slug: string; title: string; desc: string; body: string }> = [];

  if (job.singlePage) {
    const html = fs.readFileSync(path.join(job.dir, 'index.html'), 'utf8');
    const main = pick(/<main class="cw-body">([\s\S]*?)<\/main>/, html);
    const body = main
      /* 单页课件原本就只有一个 .container，直接当一章 */
      .replace(/\n\s*$/, '');
    chapters.push({
      slug: job.singleAnchor || 'practice',
      title: job.singleTitle || item.name,
      desc: job.singleDesc || item.description || '',
      body: indent(fixPaths(body), 4),
    });
  } else {
    const flat = flatten(item.children);
    if (!flat.length) throw new Error(job.dir + ' 的 item.json 没有可合并的章节');

    for (const node of flat) {
      const file = path.join(job.dir, node.entry as string);
      if (!fs.existsSync(file)) throw new Error('章节文件不存在：' + file);
      const html = fs.readFileSync(file, 'utf8');

      const h1 = pick(/<h1 class="cw-title">([\s\S]*?)<\/h1>/, html);
      const lead = pick(/<p class="cw-lead">([\s\S]*?)<\/p>/, html);
      const main = pick(/<main class="cw-body">([\s\S]*?)<\/main>/, html);
      if (!main) throw new Error('章节正文为空：' + file);

      chapters.push({
        slug: node.slug,
        title: node.name || h1 || node.slug,
        desc: lead,
        /* 正文里可能残留页脚翻页，去掉 */
        body: indent(fixPaths(main).replace(/<footer class="cw-foot">[\s\S]*?<\/footer>/g, '').trim(), 4),
        // 保留完整标题供 data-full-title 使用
      } as any);

      (chapters[chapters.length - 1] as any).fullTitle = h1;
    }
  }

  /* ---------- 2. 拼章节 HTML ---------- */
  const total = chapters.length;
  const sections = chapters
    .map((c, i) => {
      const full = (c as any).fullTitle as string | undefined;
      const heading = full || c.title;
      const attrTitle = c.title.replace(/"/g, '&quot;');
      const attrDesc = c.desc ? ' data-desc="' + c.desc.replace(/"/g, '&quot;') + '"' : '';
      return `    <section class="cw-chapter" id="${c.slug}" data-title="${attrTitle}"${attrDesc}>
      <span class="cw-chapter__index">第 ${i + 1} 章 / 共 ${total} 章</span>
      <h2 class="cw-chapter__title">${heading}</h2>
${c.desc ? '      <p class="cw-chapter__desc">' + c.desc + '</p>\n' : ''}
      <div class="cw-chapter__body">
${c.body}
      </div>
    </section>`;
    })
    .join('\n\n');

  /* ---------- 3. 单文件外壳 ---------- */
  const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${item.name}</title>
<link rel="stylesheet" href="../../_shared/courseware-kit.css">
<link rel="stylesheet" href="assets/${job.css}">
<script src="../../_shared/theme-boot.js"></script>
</head>
<body class="cw">
<div class="cw-page">

  <header class="cw-head">
    <ol class="cw-crumbs">
      <li class="cw-crumbs__item">${item.name}</li>
      <li class="cw-crumbs__item cw-crumbs__item--current">共 ${total} 章</li>
    </ol>
    <h1 class="cw-title">${item.name}</h1>
    <p class="cw-lead">${item.description || ''}</p>
  </header>

  <main class="cw-body">

${sections}

  </main>

</div>
<script src="../../_shared/courseware-kit.js"></script>
<script src="assets/${job.js}"></script>
</body>
</html>
`;

  fs.writeFileSync(indexPath, page, 'utf8');

  /* 廉价自检：写完立刻读回，章节数不符就抛错，避免"以为写了" */
  const written = fs.readFileSync(indexPath, 'utf8');
  const writtenChapters = (written.match(/<section class="cw-chapter"/g) || []).length;
  if (writtenChapters !== total) {
    throw new Error(job.slug + ' 写入后章节数不符：期望 ' + total + '，实际 ' + writtenChapters);
  }

  /* 本课件 JS 里的相对路径也修一遍（防再次漏改） */
  const assetsDir = path.join(job.dir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const f of fs.readdirSync(assetsDir)) {
      if (f.endsWith('.js')) fixJsAssetPaths(path.join(assetsDir, f));
    }
  }

  /* ---------- 4. item.json 改成单文件契约 ---------- */
  const nextItem: any = {
    name: item.name,
    description: item.description,
    icon: item.icon,
    order: item.order,
    main: 'index.html',
    chapters: 'auto',
  };
  fs.writeFileSync(itemPath, JSON.stringify(nextItem, null, 2) + '\n', 'utf8');

  const dupes: string[] = [];
  const seen: Record<string, true> = {};
  for (const c of chapters) {
    if (seen[c.slug]) dupes.push(c.slug);
    seen[c.slug] = true;
  }
  if (dupes.length) throw new Error(job.slug + ' 章节 id 重复：' + dupes.join(', '));

  report.push(`${job.slug}: ${total} 章，${(page.length / 1024).toFixed(1)} KB → index.html`);
}

console.log(report.join('\n'));
