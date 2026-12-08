/**
 * 课件 CSS 令牌化转换器
 *
 * 用途：把从官网搬来的课件样式表，机械地改造成使用设计系统令牌的版本，
 * 同时清掉 Chrome 80 不支持的写法和移动端/装潢性规则。
 *
 * 设计原则：
 *   - 不重写选择器结构（正文 HTML 不动的代价），只换值
 *   - 每个值都必须落到令牌上；落不到就报进报告，由人工裁决
 *   - 宁可报告一条，也不静默保留一个硬编码值
 *
 * 用法：
 *   bun scripts/restyle-css.ts --slug ascii --src .cache/analysis/ascii.css --out resources/01-computer-basics/ascii/assets/ascii.css [--analyze]
 *   --analyze 只输出色值/间距/字号清单与映射建议，不写文件
 */
import fs from 'node:fs';
import path from 'node:path';

/* ---------- 参数 ---------- */
const argv = process.argv.slice(2);
function arg(name: string): string {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && argv[i + 1].charAt(0) !== '-' ? argv[i + 1] : '';
}
const slug = arg('slug');
const srcPath = arg('src');
const outPath = arg('out');
const analyzeOnly = argv.indexOf('--analyze') >= 0;
const dropList = (arg('drop') || '').split(',').map((s) => s.trim()).filter(Boolean);
const dropExact = (arg('drop-exact') || '').split(',').map((s) => s.trim()).filter(Boolean);
const varMapFile = arg('varmap');
const invertBlocks = (arg('invert-blocks') || '').split(',').map((s) => s.trim()).filter(Boolean);
const autoMap = argv.indexOf('--auto-map') >= 0;
const autoMapThreshold = Number(arg('auto-threshold') || '80');

if (!srcPath) {
  console.error('用法：bun scripts/restyle-css.ts --src <原css> [--out <目标css>] [--slug <名>] [--analyze]');
  process.exit(1);
}

/* ---------- 令牌表（与 courseware-kit.css 保持一致） ---------- */
const TOKENS: Record<string, string> = {
  '--bg-main': '#ffffff',
  '--bg-side': '#f3f1ec',
  '--bg-cat': '#fbfaf7',
  '--bg-card': '#ffffff',
  '--bg-input': '#ffffff',
  '--bg-btn': '#ffffff',
  '--hover': '#e8e5dc',
  '--border': '#d8d4ca',
  '--border-strong': '#c2bcae',
  '--text': '#232019',
  '--text-dim': '#6e6a61',
  '--text-faint': '#9a9589',
  '--accent': '#2a6fbb',
  '--accent-fill': '#3577cd',
  '--accent-soft': '#e8eef6',
  '--ok': '#2f8a5b',
  '--ok-soft': '#e6f2ea',
  '--warn': '#a86f0d',
  '--warn-soft': '#f7efdc',
  '--danger': '#b8412f',
  '--danger-soft': '#f8e8e4',
  '--info': '#2a6fbb',
  '--info-soft': '#e8eef6',
};

const FS_SCALE = [
  { token: 'var(--fs-xs)', px: 12 },
  { token: 'var(--fs-sm)', px: 13 },
  { token: 'var(--fs-md)', px: 14 },
  { token: 'var(--fs-lg)', px: 16 },
  { token: 'var(--fs-xl)', px: 20 },
  { token: 'var(--fs-2xl)', px: 26 },
];

const SP_SCALE = [
  { token: 'var(--sp-1)', px: 4 },
  { token: 'var(--sp-2)', px: 8 },
  { token: 'var(--sp-3)', px: 12 },
  { token: 'var(--sp-4)', px: 16 },
  { token: 'var(--sp-5)', px: 24 },
  { token: 'var(--sp-6)', px: 32 },
  { token: 'var(--sp-7)', px: 48 },
  { token: 'var(--sp-8)', px: 64 },
];

const RADIUS_SCALE = [
  { token: 'var(--radius-sm)', px: 3 },
  { token: 'var(--radius)', px: 4 },
  { token: 'var(--radius-md)', px: 8 },
  { token: 'var(--radius-pill)', px: 10 },
];

/* ---------- 色值工具 ---------- */
function normalizeHex(hex: string): string {
  let h = hex.replace('#', '').toLowerCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return '#' + h.slice(0, 6);
}

/** 把 rgb()/rgba() 转成 #rrggbb（忽略 alpha，alpha 规则单独处理） */
function rgbToHex(input: string): string | null {
  const m = input.match(/rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)/i);
  if (!m) return null;
  const toHex = (v: string) => Math.max(0, Math.min(255, Math.round(Number(v)))).toString(16).padStart(2, '0');
  return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
}

const NAMED: Record<string, string> = {
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
};

/** 统一把任意色值写法转成 #rrggbb；无法识别返回 null */
function toHex(raw: string): string | null {
  const v = String(raw).trim().toLowerCase();
  if (v.charAt(0) === '#') return normalizeHex(v);
  if (v.indexOf('rgb') === 0) return rgbToHex(v);
  if (NAMED[v]) return NAMED[v];
  return null;
}

/** 找最接近的令牌（按 RGB 距离），用于自动建议 */
function nearestToken(raw: string): { token: string; distance: number } {
  const target = toHex(raw);
  if (!target) return { token: '(无法识别)', distance: -1 };
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(normalizeHex(h).slice(i, i + 2), 16));
  const [tr, tg, tb] = rgb(target);
  let best = { token: '--text', distance: Number.MAX_VALUE };
  for (const [token, value] of Object.entries(TOKENS)) {
    if (value.indexOf('#') !== 0) continue;
    const [r, g, b] = rgb(value);
    const distance = Math.sqrt((r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2);
    if (distance < best.distance) best = { token, distance };
  }
  return best;
}

/* ---------- 收集器（分析模式与转换模式共用） ---------- */
interface Report {
  colors: Map<string, { count: number; contexts: string[] }>;
  fontSizes: Map<string, number>;
  spacings: Map<string, number>;
  radii: Map<string, number>;
  flexGap: Array<{ selector: string; value: string; dir: string }>;
  banned: Array<{ selector: string; prop: string; value: string }>;
  gradients: Array<{ selector: string; value: string }>;
  shadows: Array<{ selector: string; value: string }>;
  autoMapped: string[];
  untouchedVars: Set<string>;
}
const report: Report = {
  colors: new Map(),
  fontSizes: new Map(),
  spacings: new Map(),
  radii: new Map(),
  flexGap: [],
  banned: [],
  gradients: [],
  shadows: [],
  autoMapped: [],
  untouchedVars: new Set(),
};

function noteColor(raw: string, context: string) {
  const key = raw.replace(/\s+/g, '').toLowerCase();
  const entry = report.colors.get(key) || { count: 0, contexts: [] };
  entry.count += 1;
  if (entry.contexts.length < 4 && entry.contexts.indexOf(context) < 0) entry.contexts.push(context);
  report.colors.set(key, entry);
}

/* ---------- CSS 切块（处理嵌套 @media） ---------- */
interface Block {
  selector: string;
  decls: string[];
  media: string | null;
}

function parseRules(css: string, media: string | null = null): Block[] {
  const out: Block[] = [];
  let depth = 0;
  let i = 0;
  let start = 0;
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  while (i < clean.length) {
    const ch = clean[i];
    if (ch === '{') {
      depth += 1;
      if (depth === 1) {
        /* 顶层块开始：selector 是 start..i 之间 */
      }
      i += 1;
      continue;
    }
    if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const chunk = clean.slice(start, i);
        const braceIdx = chunk.indexOf('{');
        if (braceIdx >= 0) {
          const selector = chunk.slice(0, braceIdx).trim();
          const body = chunk.slice(braceIdx + 1).trim();
          if (selector.charAt(0) === '@' && /@(media|supports)/i.test(selector)) {
            out.push(...parseRules(body, selector));
          } else if (selector.charAt(0) === '@') {
            /* @keyframes、@font-face 等整块保留 */
            out.push({ selector, decls: [body], media });
          } else {
            out.push({ selector, decls: body.split(';').map((d) => d.trim()).filter(Boolean), media });
          }
        }
        start = i + 1;
      }
      i += 1;
      continue;
    }
    i += 1;
  }
  return out;
}

/* ---------- 值转换 ---------- */
function nearestFromScale(px: number, scale: Array<{ token: string; px: number }>) {
  let best = scale[0];
  let bestDiff = Number.MAX_VALUE;
  for (const item of scale) {
    const diff = Math.abs(item.px - px);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = item;
    }
  }
  return best;
}

function mapFontSize(px: number): string {
  if (px >= 34) {
    /* 可视化字号（docs/01 §5.1）：只允许 1.5 / 2 / 2.5 / 3 */
    const n = px >= 70 ? 3 : px >= 55 ? 2.5 : px >= 44 ? 2 : 1.5;
    return 'calc(var(--fs-2xl) * ' + n + ')';
  }
  return nearestFromScale(px, FS_SCALE).token;
}

function mapSpacing(px: number): string {
  if (px === 0) return '0';
  return nearestFromScale(px, SP_SCALE).token;
}

function mapRadius(px: number): string {
  if (px >= 100) return '50%';
  return nearestFromScale(px, RADIUS_SCALE).token;
}

/* ---------- 上下文判断 ---------- */
/** 块内是否有「实心强调色背景」（按钮/标签/标记块），用于决定白字去向 */
function blockHasStrongBg(block: Block): boolean {
  return block.decls.some((d) => {
    const m = d.match(/^background(?:-color)?\s*:\s*(.+)$/i);
    if (!m) return false;
    return /var\(--(accent|accent-fill|danger|ok|warn|info|teal|coral|blue|gold|red|green|yellow)/.test(m[1]);
  });
}

/** 逐条声明转换；返回 null 表示删除该声明 */
function convertDecl(decl: string, block: Block, colorMap: Map<string, string>): string | null {
  const idx = decl.indexOf(':');
  if (idx < 0) return decl;
  const prop = decl.slice(0, idx).trim().toLowerCase();
  let value = decl.slice(idx + 1).trim();
  const context = block.selector.slice(0, 48);

  /* 禁用特性 */
  if (prop === 'backdrop-filter' || prop === '-webkit-backdrop-filter') return null;
  if (prop === 'color-scheme') return null;
  if (prop === 'scrollbar-width' || prop === 'scrollbar-color') return null;
  if (prop === 'aspect-ratio') {
    report.banned.push({ selector: context, prop, value });
    return null;
  }

  /* 深色面板（原站用深底 + 白字表达区块）：底色改成随主题翻转的面板色，文字回正文色 */
  if (invertBlocks.some((d) => block.selector.indexOf(d) >= 0)) {
    if (/^background/.test(prop)) return prop + ':var(--bg-cat)';
    if (/^(color|fill)$/.test(prop) && /^(white|#fff|#ffffff)$/i.test(value.trim())) return prop + ':var(--text)';
  }
  if (prop === 'inset') {
    const parts = value.split(/\s+/);
    const map = parts.length === 1
      ? { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0] }
      : parts.length === 2
        ? { top: parts[0], right: parts[1], bottom: parts[0], left: parts[1] }
        : { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3] || parts[1] };
    return 'top:' + map.top + ';right:' + map.right + ';bottom:' + map.bottom + ';left:' + map.left;
  }

  /* color-mix（Chrome 111+）：取第一个颜色做纯色替代 */
  if (/color-mix\(/i.test(value)) {
    const mixes = value.match(/color-mix\([^)]*\)/gi) || [];
    for (const mix of mixes) {
      const colors = mix.match(/var\(--[a-z0-9-]+\)|#[0-9a-fA-F]{3,8}/gi) || [];
      value = value.replace(mix, colors[0] || 'var(--border)');
    }
    if (prop === 'box-shadow') {
      report.shadows.push({ selector: context, value: 'color-mix' });
      return 'box-shadow:var(--shadow-1)';
    }
  }

  /* 渐变 */
  if (/gradient\(/i.test(value)) {
    report.gradients.push({ selector: context, value: value.slice(0, 80) });
    const colors = value.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g) || [];
    if (colors.length > 0) {
      const mapped = colorMap.get(normalizeHex(String(colors[0] || '#ffffff')));
      value = mapped ? 'var(' + mapped + ')' : 'var(--bg-cat)';
    } else {
      value = 'var(--bg-cat)';
    }
    if (prop === 'background') return 'background-color:' + value;
    return prop + ':' + value;
  }

  /* 色值替换 */
  const isColorProp = /^(color|background|background-color|border|border-[a-z]+|outline|outline-color|fill|stroke|text-decoration-color|accent-color|caret-color|column-rule|box-shadow)$/.test(prop);
  if (isColorProp || /#[0-9a-fA-F]{3,8}|rgba?\(|white|black/.test(value)) {
    value = value.replace(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(white|black)\b/g, (raw) => {
      const normalized = raw.charAt(0) === '#' ? normalizeHex(raw) : raw.charAt(0) === 'r' ? rgbToHex(raw) || raw : NAMED[raw] || raw;
      if (normalized === 'transparent') return raw;
      /* 带 alpha 的 rgba（遮罩、细边框）原样保留：换成实色会丢掉层次 */
      if (/^rgba\(/i.test(raw) && /,\s*0?\.?\d+\s*\)$/.test(raw) && /,\s*(0?\.\d+|0)\s*\)$/.test(raw)) {
        return raw;
      }
      /* 深色面板：原站用深底+白字表达「区块」，统一后改成随主题翻转的面板底 + 正文色 */
      if (invertBlocks.some((d) => block.selector.indexOf(d) >= 0)) {
        if (/^background/.test(prop)) return 'var(--bg-cat)';
        if (/^(color|fill)$/.test(prop)) return 'var(--text)';
      }
      /* 白色分流：当底色→卡片底；当文字/描边→正文色（深色块已统一改成浅底）
         所在块有强调色实心背景时，白字用 --accent-fg */
      if (normalized === '#ffffff') {
        if (/^background/.test(prop)) return 'var(--bg-card)';
        if (/^(color|fill|stroke|border|border-[a-z]+)$/.test(prop)) {
          return blockHasStrongBg(block) ? 'var(--accent-fg)' : 'var(--text)';
        }
      }
      if (normalized === '#000000') {
        if (/^background/.test(prop)) return 'var(--bg-cat)';
        return 'var(--text)';
      }
      const mapped = colorMap.get(normalized);
      if (mapped) return 'var(' + mapped + ')';
      /* 自动映射：色值离某个令牌足够近就直接归位（gui 这类 159 种细节灰阶的课件） */
      if (autoMap) {
        const near = nearestToken(normalized);
        if (near.distance >= 0 && near.distance <= autoMapThreshold) {
          report.autoMapped.push(normalized + ' → ' + near.token + ' (' + Math.round(near.distance) + ')');
          return 'var(' + near.token + ')';
        }
      }
      if (/rgba?\(/.test(raw) && /,\s*0?\.\d+\s*\)/.test(raw)) {
        /* 纯透明遮罩允许保留（docs/01 §1 例外） */
        return raw;
      }
      noteColor(raw, context + ' { ' + prop + ' }');
      return raw;
    });
    if (prop === 'box-shadow' && /#[0-9a-fA-F]{3,8}|rgba?\(/.test(value) === false && value !== 'none') {
      report.shadows.push({ selector: context, value });
    }
  }

  /* 字号 */
  if (prop === 'font') {
    /* font 简写里也藏着字号：700 82px/1 var(--font-mono)、700 clamp(18px,2vw,26px) … */
    if (/clamp\(/.test(value)) {
      const sizes = value.match(/([0-9.]+)px/g) || [];
      const max = sizes.length ? Math.max(...sizes.map((s) => Number(s.replace('px', '')))) : 16;
      return prop + ':' + value.replace(/clamp\([^)]*\)/g, mapFontSize(max));
    }
    const m = value.match(/^(.*?)([0-9.]+)px(\/[^\s]+)?\s+(.+)$/);
    if (m) {
      const weight = m[1].trim();
      const size = mapFontSize(Number(m[2]));
      const lh = m[3] || '';
      const family = m[4].trim();
      return prop + ':' + [weight, size + lh, family].filter(Boolean).join(' ');
    }
    return decl;
  }

  if (prop === 'font-size') {
    const m = value.match(/^([0-9.]+)px$/);
    if (m) {
      report.fontSizes.set(value, (report.fontSizes.get(value) || 0) + 1);
      return 'font-size:' + mapFontSize(Number(m[1]));
    }
    if (/clamp\(|vw|rem|em/.test(value)) {
      const inner = value.match(/([0-9.]+)px/g) || [];
      const maxPx = inner.length ? Math.max(...inner.map((s) => Number(s.replace('px', '')))) : 16;
      report.fontSizes.set(value, (report.fontSizes.get(value) || 0) + 1);
      return 'font-size:' + mapFontSize(maxPx);
    }
    return decl;
  }

  /* 间距 */
  if (prop === 'padding' || prop === 'margin' || prop === 'padding-top' || prop === 'padding-right' || prop === 'padding-bottom' || prop === 'padding-left' || prop === 'margin-top' || prop === 'margin-right' || prop === 'margin-bottom' || prop === 'margin-left') {
    const parts = value.split(/\s+/);
    const converted = parts.map((part) => {
      const m = part.match(/^(-?)([0-9.]+)px$/);
      if (!m) {
        if (/clamp|vw|calc|%|auto/.test(part)) return part;
        return part;
      }
      report.spacings.set(part, (report.spacings.get(part) || 0) + 1);
      const sign = m[1] === '-' ? 'calc(var(--sp-1) * -1)' : '';
      if (m[1] === '-') {
        const chosen = nearestFromScale(Number(m[2]), SP_SCALE);
        return 'calc(' + chosen.token + ' * -1)';
      }
      const chosen = mapSpacing(Number(m[2]));
      return sign || chosen;
    });
    return prop + ':' + converted.join(' ');
  }

  /* 圆角 */
  if (prop === 'border-radius') {
    const parts = value.split(/\s+/);
    const converted = parts.map((part) => {
      const m = part.match(/^([0-9.]+)px$/);
      if (!m) return part;
      report.radii.set(part, (report.radii.get(part) || 0) + 1);
      return mapRadius(Number(m[1]));
    });
    return 'border-radius:' + converted.join(' ');
  }

  /* width/height 的 px 不动（尺寸不是令牌） */
  if (prop === 'width' || prop === 'height' || prop === 'min-width' || prop === 'max-width' || prop === 'min-height' || prop === 'max-height') {
    return decl;
  }

  /* gap：单独记录，由调用方决定 */
  if (prop === 'gap' || prop === 'column-gap' || prop === 'row-gap') {
    const m = value.match(/^([0-9.]+)px$/);
    if (m) {
      const isColumn = block.decls.some((d) => /flex-direction\s*:\s*column/i.test(d));
      const isGrid = block.decls.some((d) => /display\s*:\s*(inline-)?grid/i.test(d));
      const isFlex = block.decls.some((d) => /display\s*:\s*(inline-)?flex/i.test(d));
      if (isFlex && !isGrid) {
        report.flexGap.push({ selector: block.selector, value, dir: isColumn ? 'column' : 'row' });
        /* grid 才能用 gap；flex 改成 grid 或用子元素 margin。这里统一改 grid。 */
        return null;
      }
      return 'gap:' + mapSpacing(Number(m[1]));
    }
    return decl;
  }

  return prop + ':' + value;
}

/* ---------- 主流程 ---------- */
const raw = fs.readFileSync(srcPath, 'utf8');

/* 色值映射：由 colorMap.json 提供（--slug 时从 .cache/analysis/<slug>.colormap.json 读） */
let colorMap = new Map<string, string>();
const mapFile = slug ? `.cache/analysis/${slug}.colormap.json` : '';
if (mapFile && fs.existsSync(mapFile)) {
  const data = JSON.parse(fs.readFileSync(mapFile, 'utf8')) as Record<string, string>;
  colorMap = new Map(Object.entries(data).map(([k, v]) => [normalizeHex(k), v]));
}

const blocks = parseRules(raw);

/* 分析模式：先只收集，输出清单 */
if (analyzeOnly) {
  for (const block of blocks) {
    for (const decl of block.decls) convertDecl(decl, block, colorMap);
  }
  const colorRows: Array<[string, number, string, string]> = [];
  for (const [raw2, info] of report.colors) {
    const nearest = nearestToken(raw2);
    colorRows.push([raw2, info.count, info.contexts[0] || '', nearest.distance < 0 ? '需指定' : '--' + nearest.token.replace(/^--/, '') + ' (' + Math.round(nearest.distance) + ')']);
  }
  colorRows.sort((a, b) => b[1] - a[1]);
  const lines: string[] = [];
  lines.push('# ' + (slug || srcPath) + ' 样式分析');
  lines.push('');
  lines.push('## 色值 ' + colorRows.length + ' 种');
  lines.push('| 原值 | 次数 | 首现上下文 | 最近令牌 |');
  lines.push('|---|---|---|---|');
  for (const [raw2, count, ctx, nearest] of colorRows) lines.push('| `' + raw2 + '` | ' + count + ' | ' + ctx + ' | ' + nearest + ' |');
  lines.push('');
  lines.push('## 字号 ' + report.fontSizes.size + ' 种');
  for (const [v, c] of [...report.fontSizes.entries()].sort((a, b) => b[1] - a[1])) lines.push('- `' + v + '` × ' + c);
  lines.push('');
  lines.push('## 间距 ' + report.spacings.size + ' 种');
  lines.push('`' + [...report.spacings.keys()].sort((a, b) => parseFloat(a) - parseFloat(b)).join('` `') + '`');
  lines.push('');
  lines.push('## 圆角 ' + report.radii.size + ' 种');
  lines.push('`' + [...report.radii.keys()].sort((a, b) => parseFloat(a) - parseFloat(b)).join('` `') + '`');
  lines.push('');
  lines.push('## flex 容器的 gap ' + report.flexGap.length + ' 处');
  for (const g of report.flexGap) lines.push('- `' + g.selector + '` ' + g.value + '（' + g.dir + '）');
  lines.push('');
  lines.push('## 渐变 ' + report.gradients.length + ' 处');
  for (const g of report.gradients) lines.push('- `' + g.selector + '` ' + g.value);
  lines.push('');
  lines.push('## 其他需人工处理 ' + report.banned.length + ' 处');
  for (const b of report.banned) lines.push('- `' + b.selector + '` ' + b.prop + ': ' + b.value);
  fs.mkdirSync('.cache/analysis', { recursive: true });
  const outFile = '.cache/analysis/' + (slug || 'css') + '.analyze.md';
  fs.writeFileSync(outFile, lines.join('\n'), 'utf8');
  console.log('色值 ' + colorRows.length + ' 种 / 字号 ' + report.fontSizes.size + ' / flex gap ' + report.flexGap.length + ' / 渐变 ' + report.gradients.length + ' / 待人工 ' + report.banned.length);
  console.log('→ ' + outFile);
  process.exit(0);
}

/* 转换模式 */
if (!outPath) {
  console.error('转换模式需要 --out');
  process.exit(1);
}

const unresolved = new Set<string>();
const converted: string[] = [];
let currentMedia: string | null = null;
const mediaBuckets = new Map<string, string[]>();
const flushMedia = () => {
  if (converted.length === 0) {
    currentMedia = null;
    return;
  }
  const key = currentMedia === null ? '' : currentMedia;
  const bucket = mediaBuckets.get(key) || [];
  bucket.push(converted.join('\n'));
  mediaBuckets.set(key, bucket);
  converted.length = 0;
  currentMedia = null;
};

for (const block of blocks) {
  if (block.media !== currentMedia) {
    flushMedia();
    currentMedia = block.media;
  }
  /* @keyframes / @font-face 原样保留 */
  if (block.selector.charAt(0) === '@') {
    converted.push(block.selector + ' {' + block.decls.join(';') + '}');
    continue;
  }
  let selector = block.selector;
  /* 装潢性/已删元素的选择器直接丢（顶栏、页内导航、进度条、抽屉等） */
  if (dropList.some((d) => selector.indexOf(d) >= 0)) continue;
  /* 完全匹配的选择器（如 body 本身，背景与字体交回 kit 的 body.cw） */
  if (dropExact.some((d) => selector.split(',').map((s) => s.trim()).indexOf(d) >= 0)) continue;
  if (selector.indexOf(':focus-visible') >= 0) selector = selector.split(':focus-visible').join(':focus');
  if (selector.indexOf(':is(') >= 0 || selector.indexOf(':where(') >= 0) {
    report.banned.push({ selector: selector.slice(0, 48), prop: ':is/:where', value: '需人工展开' });
  }

  const decls: string[] = [];
  for (const decl of block.decls) {
    const result = convertDecl(decl, block, colorMap);
    if (result === null) continue;
    decls.push(...result.split(';').map((s) => s.trim()).filter(Boolean));
  }
  if (decls.length === 0) continue;
  converted.push(selector + ' {\n  ' + decls.join(';\n  ') + ';\n}');
}
flushMedia();

let cssOut = (mediaBuckets.get('') || []).join('\n\n');
for (const [media, parts] of mediaBuckets) {
  if (!media) continue;
  cssOut += '\n\n' + media + ' {\n' + parts.join('\n\n').split('\n').map((l) => (l ? '  ' + l : l)).join('\n') + '\n}';
}

/* 删掉空规则块（:root 变量被搬走、声明全被过滤后剩下的壳） */
cssOut = cssOut.replace(/[^{}]+\{\s*\}/g, '');

/* flex 容器的 gap 已删：改用子元素 margin，末位子元素清零（Chrome 80 没有 flex gap） */
const gapFixes: string[] = [];
for (const g of report.flexGap) {
  const px = mapSpacing(Number(g.value.replace('px', '')));
  const prop = g.dir === 'column' ? 'margin-bottom' : 'margin-right';
  gapFixes.push(g.selector + ' > * {\n  ' + prop + ': ' + px + ';\n}');
  gapFixes.push(g.selector + ' > *:last-child {\n  ' + prop + ': 0;\n}');
}
if (gapFixes.length > 0) {
  cssOut += '\n\n/* ---------- flex gap 兼容层（原 flex gap 改为子项 margin） ---------- */\n' + gapFixes.join('\n\n');
}

/* 原变量名 → 设计令牌（变量级映射，比逐个色值替换更彻底） */
if (varMapFile && fs.existsSync(varMapFile)) {
  const varMap = JSON.parse(fs.readFileSync(varMapFile, 'utf8')) as Record<string, string>;
  for (const [from, to] of Object.entries(varMap)) {
    cssOut = cssOut.split('var(--' + from + ')').join('var(--' + to.replace(/^--/, '') + ')');
    /* 变量定义本身也删掉，避免自引用 */
    cssOut = cssOut.replace(new RegExp('  --' + from + '\\s*:[^;]*;\\n', 'g'), '');
  }
}

/* 变量搬走后会剩下空规则块（:root）与多余空行，统一清一遍 */
cssOut = cssOut.replace(/[^{}]+\{\s*\}/g, '');
cssOut = cssOut.replace(/\n{3,}/g, '\n\n');

cssOut = '/* ' + (slug || path.basename(srcPath)) + ' —— 由 scripts/restyle-css.ts 从原站样式令牌化生成\n'
  + '   令牌来源：resources/_shared/courseware-kit.css（docs/01-tokens.md）\n'
  + '   已清：backdrop-filter / color-scheme / scrollbar-width / aspect-ratio / inset / 渐变 / 大圆角\n'
  + '   注意：flex 容器的 gap 已删除，对应容器需改为 grid（见脚本报告）*/\n\n' + cssOut + '\n';

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, cssOut, 'utf8');

/* ---------- 报告 ---------- */
const reportLines: string[] = [];
reportLines.push('# ' + (slug || srcPath) + ' CSS 令牌化报告');
reportLines.push('');
reportLines.push('- 输出：' + outPath + '（' + Buffer.byteLength(cssOut, 'utf8') + ' 字节）');
if (unresolved.size) {
  reportLines.push('- 未映射色值 ' + unresolved.size + ' 种：' + [...unresolved].join(' '));
}
reportLines.push('');
reportLines.push('## 未映射的色值（需要补 colorMap）');
for (const [raw2, info] of report.colors) {
  reportLines.push('- ' + raw2 + ' × ' + info.count + '　例：' + (info.contexts[0] || '') + '　建议：' + nearestToken(raw2).token);
}
reportLines.push('');
reportLines.push('## flex 容器的 gap（已删除，需改 grid）');
for (const g of report.flexGap) reportLines.push('- ' + g.selector + '　' + g.value + '　方向 ' + g.dir);
reportLines.push('');
reportLines.push('## 已删渐变（用首色实心替代）');
for (const g of report.gradients) reportLines.push('- ' + g.selector + '　' + g.value);
reportLines.push('');
reportLines.push('## 其他需人工处理');
for (const b of report.banned) reportLines.push('- ' + b.selector + '　' + b.prop + ': ' + b.value);
reportLines.push('');
reportLines.push('## 字号映射');
for (const [v, c] of report.fontSizes) reportLines.push('- ' + v + ' × ' + c);

if (slug) {
  fs.mkdirSync('.cache/analysis', { recursive: true });
  fs.writeFileSync('.cache/analysis/' + slug + '.restyle-report.md', reportLines.join('\n'), 'utf8');
}

console.log('生成 ' + outPath + '（' + Buffer.byteLength(cssOut, 'utf8') + ' 字节）');
console.log('未映射色值 ' + report.colors.size + ' 种 / flex gap ' + report.flexGap.length + ' 处 / 渐变 ' + report.gradients.length + ' 处 / 待人工 ' + report.banned.length + ' 处');
if (report.colors.size > 0) {
  console.log('未映射色值清单：');
  for (const [raw2, info] of report.colors) console.log('  ' + raw2 + ' × ' + info.count + '  建议 ' + nearestToken(raw2).token);
}
