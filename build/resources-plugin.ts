import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

const VIRTUAL_ID = 'virtual:resources';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
};

interface ScannedNode {
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  order?: number;
  entry?: string;
  /** 单文件课件的章节锚点 */
  anchor?: string;
  missingEntry?: boolean;
  children?: ScannedNode[];
}

interface ScannedItem {
  slug: string;
  name: string;
  description: string;
  icon: string;
  order?: number;
  url?: string;
  main?: string;
  mainMissing?: boolean;
  children?: ScannedNode[];
  hasLocalEntry: boolean;
}

interface ScannedCategory {
  slug: string;
  name: string;
  description: string;
  icon: string;
  order?: number;
  items: ScannedItem[];
}

function readJson(file: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' && v.trim() ? v : fallback;
}

function byOrderThenSlug(a: { order?: number; slug: string }, b: { order?: number; slug: string }): number {
  const ao = typeof a.order === 'number' ? a.order : null;
  const bo = typeof b.order === 'number' ? b.order : null;
  if (ao !== null && bo !== null && ao !== bo) return ao - bo;
  if (ao !== null && bo === null) return -1;
  if (ao === null && bo !== null) return 1;
  return a.slug.localeCompare(b.slug, 'zh-CN');
}

/**
 * 校验 entry/main 相对路径：必须落在 item 目录内部，且文件真实存在。
 * 返回规范化后的相对路径（用 / 分隔），越界或非法时返回 null。
 */
function safeRel(baseDir: string, rel: string): string | null {
  const normalized = rel.split('\\').join('/').replace(/^\.\/+/, '');
  if (!normalized || normalized.indexOf('..') !== -1) return null;
  const abs = path.normalize(path.join(baseDir, normalized));
  const base = path.normalize(baseDir);
  if (abs !== base && !abs.startsWith(base + path.sep)) return null;
  return normalized;
}

/** HTML 实体最小解码（章节标题里会出现 &quot; / &amp;） */
function decodeEntities(text: string): string {
  return text
    .split('&quot;').join('"')
    .split('&#39;').join("'")
    .split('&lt;').join('<')
    .split('&gt;').join('>')
    .split('&amp;').join('&');
}

/**
 * 从单文件课件里读出章节：<section class="cw-chapter" id="..." data-title="..." data-desc="...">
 * 顺序 = DOM 顺序；没有 id 的 section 跳过。
 * 规则见 docs/04-courseware-page.md。
 */
function parseChapters(htmlFile: string): ScannedNode[] {
  if (!fs.existsSync(htmlFile)) return [];
  const html = fs.readFileSync(htmlFile, 'utf8');
  const out: ScannedNode[] = [];
  const seen: Record<string, true> = {};
  const tagRe = /<section\b[^>]*class="[^"]*\bcw-chapter\b[^"]*"[^>]*>/g;

  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(html)) !== null) {
    const tag = match[0];
    const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
    if (!id || seen[id]) continue;
    if ((tag.match(/data-chapter="skip"/) || [])[1] !== undefined) continue;
    seen[id] = true;

    const rawTitle = (tag.match(/data-title="([^"]*)"/) || [])[1];
    const rawDesc = (tag.match(/data-desc="([^"]*)"/) || [])[1];
    out.push({
      slug: id,
      name: decodeEntities(rawTitle && rawTitle.trim() ? rawTitle : id),
      description: rawDesc ? decodeEntities(rawDesc) : undefined,
      anchor: id,
    });
  }

  return out;
}

/** 递归扫描 children：跳过重复 slug、丢弃既无页面又无子节点的空节点 */
function scanNodes(raw: unknown, itemDir: string): ScannedNode[] {
  if (!Array.isArray(raw)) return [];
  const out: ScannedNode[] = [];
  const seen: Record<string, true> = {};

  for (let i = 0; i < raw.length; i += 1) {
    const one = raw[i];
    if (!one || typeof one !== 'object') continue;
    const obj = one as Record<string, unknown>;

    const slug = str(obj.slug, '');
    if (!slug || seen[slug]) continue;
    seen[slug] = true;

    const node: ScannedNode = {
      slug: slug,
      name: str(obj.name, slug),
      order: typeof obj.order === 'number' ? obj.order : undefined,
      children: scanNodes(obj.children, itemDir),
    };
    if (typeof obj.description === 'string' && obj.description) node.description = obj.description;
    if (typeof obj.icon === 'string' && obj.icon) node.icon = obj.icon;
    if (typeof obj.anchor === 'string' && obj.anchor) node.anchor = obj.anchor;

    const rawEntry = typeof obj.entry === 'string' && obj.entry.trim() ? obj.entry.trim() : '';
    if (rawEntry) {
      const rel = safeRel(itemDir, rawEntry);
      if (rel) {
        node.entry = rel;
        node.missingEntry = !fs.existsSync(path.join(itemDir, rel));
      } else {
        node.entry = rawEntry;
        node.missingEntry = true;
      }
    }

    const hasKids = !!(node.children && node.children.length > 0);
    /* 既没有页面/锚点、也没有子节点的节点没有意义，直接丢弃；
       只有 children 的纯容器节点必须保留（文件树的分组层） */
    if (!node.entry && !node.anchor && !hasKids) continue;
    if (!hasKids) delete node.children;
    out.push(node);
  }

  out.sort(byOrderThenSlug);
  return out;
}

/** 扫描 resources/ 得到分类 → 项目 → 子目录的树 */
export function scanResources(root: string): ScannedCategory[] {
  if (!fs.existsSync(root)) return [];
  const categories: ScannedCategory[] = [];
  const catDirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory());

  for (const catDir of catDirs) {
    /* 下划线开头的目录是共享资产（_shared），不参与扫描 */
    if (catDir.name.charAt(0) === '_') continue;

    const catPath = path.join(root, catDir.name);
    const catMeta = readJson(path.join(catPath, 'category.json'));
    if (!catMeta) continue;

    const items: ScannedItem[] = [];
    const itemDirs = fs.readdirSync(catPath, { withFileTypes: true }).filter((d) => d.isDirectory());

    for (const itemDir of itemDirs) {
      const itemPath = path.join(catPath, itemDir.name);
      const itemMeta = readJson(path.join(itemPath, 'item.json'));
      if (!itemMeta) continue;

      const item: ScannedItem = {
        slug: itemDir.name,
        name: str(itemMeta.name, itemDir.name),
        description: str(itemMeta.description, ''),
        icon: str(itemMeta.icon, 'file-text'),
        order: typeof itemMeta.order === 'number' ? itemMeta.order : undefined,
        hasLocalEntry: fs.existsSync(path.join(itemPath, 'index.html')),
      };

      const url = typeof itemMeta.url === 'string' && itemMeta.url.trim() ? itemMeta.url.trim() : '';
      if (url) item.url = url;

      const rawMain = typeof itemMeta.main === 'string' && itemMeta.main.trim() ? itemMeta.main.trim() : '';
      if (rawMain) {
        const rel = safeRel(itemPath, rawMain);
        item.main = rel || rawMain;
        item.mainMissing = !rel || !fs.existsSync(path.join(itemPath, rel));
      }

      /* 手写 children 优先；否则若声明了 chapters:"auto"，就从 main 指向的 HTML 里读章节 */
      let nodes = scanNodes(itemMeta.children, itemPath);
      if (nodes.length === 0 && itemMeta.chapters === 'auto') {
        const mainFile = item.main ? path.join(itemPath, item.main) : path.join(itemPath, 'index.html');
        const auto = parseChapters(mainFile);
        /* 只有一章就不必再挂一层子目录 */
        nodes = auto.length >= 2 ? auto : [];
      }
      if (nodes.length > 0) item.children = nodes;

      items.push(item);
    }

    items.sort(byOrderThenSlug);
    categories.push({
      slug: catDir.name,
      name: str(catMeta.name, catDir.name),
      description: str(catMeta.description, ''),
      icon: str(catMeta.icon, 'folder'),
      order: typeof catMeta.order === 'number' ? catMeta.order : undefined,
      items: items,
    });
  }

  categories.sort(byOrderThenSlug);
  return categories;
}

/** dev 下把 /resources/* 映射到磁盘 */
function staticMiddleware(root: string) {
  return function (req: IncomingMessage, res: ServerResponse, next: () => void): void {
    const rawUrl = (req.url || '/').split('?')[0];
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawUrl);
    } catch {
      decoded = rawUrl;
    }
    const target = path.normalize(path.join(root, decoded));
    if (target !== root && !target.startsWith(root + path.sep)) {
      res.statusCode = 403;
      res.end('forbidden');
      return;
    }

    fs.stat(target, (err, stat) => {
      const file = !err && stat.isDirectory() ? path.join(target, 'index.html') : target;
      fs.stat(file, (err2, stat2) => {
        if (err2 || !stat2.isFile()) {
          next();
          return;
        }
        res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-cache');
        fs.createReadStream(file).pipe(res);
      });
    });
  };
}

export function resourcesPlugin(): Plugin {
  const rootDir = path.resolve(process.cwd(), 'resources');
  let outDir = 'dist';

  return {
    name: 'courseware-resources',

    configResolved(config) {
      outDir = config.build.outDir;
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },

    load(id) {
      if (id !== RESOLVED_ID) return null;
      const data = scanResources(rootDir);
      return 'export const categories = ' + JSON.stringify(data) + ';\nexport default categories;\n';
    },

    configureServer(server) {
      server.middlewares.use('/resources', staticMiddleware(rootDir));

      const refresh = (file: string) => {
        const normalized = file.split(path.sep).join('/');
        if (!normalized.includes('/resources/')) return;
        /* _shared 变更（样式/脚本）也要刷新：课件在 iframe 里，整页重载最省心 */
        if (!/\/(category|item)\.json$/.test(normalized) && !normalized.endsWith('/index.html')) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };

      server.watcher.add(path.join(rootDir, '**/*'));
      server.watcher.on('add', refresh);
      server.watcher.on('change', refresh);
      server.watcher.on('unlink', refresh);
    },

    closeBundle() {
      const dest = path.resolve(process.cwd(), outDir, 'resources');
      if (!fs.existsSync(rootDir)) return;
      fs.rmSync(dest, { recursive: true, force: true });
      fs.cpSync(rootDir, dest, { recursive: true });
    },
  };
}

export default resourcesPlugin;
