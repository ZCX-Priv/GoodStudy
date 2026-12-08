import { categories as scanned } from 'virtual:resources';
import type { ResourceCategory, ResourceItem, ResourceNode } from '../types';

export interface ResolvedNode {
  slug: string;
  name: string;
  description: string;
  icon: string;
  /** 稳定 id：categorySlug/itemSlug[/nodeSlug/...] */
  id: string;
  /** 从 item 往下到本节点的 slug 链 */
  path: string[];
  /** 相对 item 目录的页面路径；单文件章节或纯容器为空串 */
  entry: string;
  /** 单文件课件里的章节锚点；多文件课件为空串 */
  anchor: string;
  /** 所属课件的 id（= 标签 id），用于"同一课件只占一个标签" */
  ownerId: string;
  /** 可直接加载的地址（单文件章节带 #anchor）；空串表示不可打开 */
  src: string;
  /** 1 = item 直属子节点 */
  depth: number;
  hasChildren: boolean;
  openable: boolean;
  missingEntry: boolean;
  children: ResolvedNode[];
  /** 搜索结果：自己或子孙命中关键字 */
  matched: boolean;
}

export interface ResolvedItem extends ResourceItem {
  categorySlug: string;
  categoryName: string;
  /** item 主页地址（main → url → 第一个可打开子节点 → index.html） */
  src: string;
  /** 稳定 id：categorySlug/itemSlug */
  id: string;
  nodes: ResolvedNode[];
  /** "auto" 表示章节是从 main 指向的 HTML 里读出来的 */
  chapters?: 'auto';
  /** 该 item 下可打开的页面总数 */
  pageCount: number;
  matched: boolean;
}

export interface ResolvedCategory extends Omit<ResourceCategory, 'items' | 'children'> {
  items: ResolvedItem[];
}

function itemDir(catSlug: string, itemSlug: string): string {
  return '/resources/' + catSlug + '/' + itemSlug + '/';
}

function resolveNodes(
  catSlug: string,
  itemSlug: string,
  mainPath: string,
  raw: ResourceNode[] | undefined,
  depth: number,
  parentPath: string[],
  parentId: string,
  ownerId: string
): ResolvedNode[] {
  if (!raw || raw.length === 0) return [];
  const dir = itemDir(catSlug, itemSlug);
  const out: ResolvedNode[] = [];

  for (const node of raw) {
    const path = parentPath.concat([node.slug]);
    const id = parentId + '/' + node.slug;
    const entry = node.entry || '';
    const anchor = node.anchor || '';
    const missingEntry = !!node.missingEntry;

    /* 单文件课件的章节：整页地址 + #锚点；多文件课件：直接指向页面 */
    let src = '';
    if (anchor) src = dir + mainPath + '#' + anchor;
    else if (entry !== '' && !missingEntry) src = dir + entry;

    const children = resolveNodes(catSlug, itemSlug, mainPath, node.children, depth + 1, path, id, ownerId);

    out.push({
      slug: node.slug,
      name: node.name,
      description: node.description || '',
      icon: node.icon || 'file-text',
      id: id,
      path: path,
      entry: entry,
      anchor: anchor,
      ownerId: ownerId,
      src: src,
      depth: depth,
      hasChildren: children.length > 0,
      openable: src !== '',
      missingEntry: missingEntry,
      children: children,
      matched: false,
    });
  }

  return out;
}

/** 深度优先找第一个可打开的后代：item 没有 main 时兜底，也是合集点开时的默认落点 */
export function firstOpenableNode(nodes: ResolvedNode[]): ResolvedNode | null {
  for (const node of nodes) {
    if (node.openable) return node;
    const deeper = firstOpenableNode(node.children);
    if (deeper) return deeper;
  }
  return null;
}

/** 按锚点找章节节点：iframe 上报过「停在哪一章」，再点合集就回到那一章 */
export function findNodeByAnchor(nodes: ResolvedNode[], anchor: string): ResolvedNode | null {
  if (!anchor) return null;
  for (const node of nodes) {
    if (node.anchor === anchor) return node;
    const deeper = findNodeByAnchor(node.children, anchor);
    if (deeper) return deeper;
  }
  return null;
}

function countPages(nodes: ResolvedNode[]): number {
  let sum = 0;
  for (const node of nodes) {
    if (node.openable) sum += 1;
    sum += countPages(node.children);
  }
  return sum;
}

function resolveItem(cat: ResourceCategory, item: ResourceItem): ResolvedItem {
  const id = cat.slug + '/' + item.slug;
  const nodes = resolveNodes(cat.slug, item.slug, item.main || 'index.html', item.children, 1, [], id, id);

  const src = resolveItemSrc(cat.slug, item, nodes);
  /* 单文件课件：nodes 为空时 main 本身就是唯一一页；多章节时章节即页数，不再重复计 main */
  const nodePages = countPages(nodes);
  const entryPage = item.main && !item.mainMissing ? 0 : item.hasLocalEntry ? 1 : 0;
  const mainPage = item.main && !item.mainMissing && nodePages === 0 ? 1 : 0;
  const localPages = entryPage + mainPage + nodePages;

  return {
    slug: item.slug,
    name: item.name,
    description: item.description,
    icon: item.icon,
    order: item.order,
    url: item.url,
    main: item.main,
    children: item.children,
    hasLocalEntry: item.hasLocalEntry,
    mainMissing: item.mainMissing,
    categorySlug: cat.slug,
    categoryName: cat.name,
    src: src,
    id: id,
    nodes: nodes,
    chapters: item.chapters,
    pageCount: localPages,
    matched: false,
  };
}

function resolveItemSrc(catSlug: string, item: ResourceItem, nodes: ResolvedNode[]): string {
  if (item.url && item.url.trim()) return item.url.trim();
  if (item.main && !item.mainMissing) return itemDir(catSlug, item.slug) + item.main;

  const first = firstOpenableNode(nodes);
  if (first) return first.src;

  if (item.hasLocalEntry) return itemDir(catSlug, item.slug) + 'index.html';
  return '';
}

export const categories: ResolvedCategory[] = scanned.map((cat) => {
  const items = cat.items.map((item) => resolveItem(cat, item));
  return {
    slug: cat.slug,
    name: cat.name,
    description: cat.description,
    icon: cat.icon,
    order: cat.order,
    items: items,
  };
});

export const totalItemCount: number = categories.reduce((sum, cat) => sum + cat.items.length, 0);

export const totalPageCount: number = categories.reduce(
  (sum, cat) => sum + cat.items.reduce((s, item) => s + item.pageCount, 0),
  0
);

/** 全量节点索引：id → item 或 node */
const index: Record<string, ResolvedItem | ResolvedNode> = {};

function indexNodes(nodes: ResolvedNode[]): void {
  for (const node of nodes) {
    index[node.id] = node;
    indexNodes(node.children);
  }
}

for (const cat of categories) {
  for (const item of cat.items) {
    index[item.id] = item;
    indexNodes(item.nodes);
  }
}

export function findNode(id: string): ResolvedItem | ResolvedNode | null {
  return index[id] || null;
}

/** 兼容旧调用：只找 item */
export function findItem(id: string): ResolvedItem | null {
  const hit = index[id];
  if (!hit) return null;
  return (hit as ResolvedItem).categorySlug !== undefined ? (hit as ResolvedItem) : null;
}

export function isResolvedItem(node: ResolvedItem | ResolvedNode): node is ResolvedItem {
  return (node as ResolvedItem).categorySlug !== undefined;
}

/** 节点能否打开 */
export function isOpenable(node: ResolvedItem | ResolvedNode): boolean {
  if (isResolvedItem(node)) return node.src !== '';
  return node.openable;
}

function cloneNode(node: ResolvedNode, children: ResolvedNode[], matched: boolean): ResolvedNode {
  return {
    slug: node.slug,
    name: node.name,
    description: node.description,
    icon: node.icon,
    id: node.id,
    path: node.path,
    entry: node.entry,
    anchor: node.anchor,
    ownerId: node.ownerId,
    src: node.src,
    depth: node.depth,
    hasChildren: children.length > 0,
    openable: node.openable,
    missingEntry: node.missingEntry,
    children: children,
    matched: matched,
  };
}

function filterNodes(nodes: ResolvedNode[], key: string): { nodes: ResolvedNode[]; hit: boolean } {
  const out: ResolvedNode[] = [];
  let anyHit = false;

  for (const node of nodes) {
    const selfHit = (node.name + ' ' + node.description).toLowerCase().indexOf(key) !== -1;
    const sub = filterNodes(node.children, key);
    if (!selfHit && !sub.hit) continue;
    const childHit = sub.hit;
    out.push(cloneNode(node, sub.nodes, selfHit || childHit));
    anyHit = true;
  }

  return { nodes: out, hit: anyHit };
}

function cloneItem(item: ResolvedItem, nodes: ResolvedNode[], matched: boolean): ResolvedItem {
  return {
    slug: item.slug,
    name: item.name,
    description: item.description,
    icon: item.icon,
    order: item.order,
    url: item.url,
    main: item.main,
    children: item.children,
    hasLocalEntry: item.hasLocalEntry,
    mainMissing: item.mainMissing,
    categorySlug: item.categorySlug,
    categoryName: item.categoryName,
    src: item.src,
    id: item.id,
    nodes: nodes,
    chapters: item.chapters,
    pageCount: item.pageCount,
    matched: matched,
  };
}

/** 按关键字过滤；命中子节点时保留整条父链 */
export function filterCategories(keyword: string): ResolvedCategory[] {
  const key = keyword.trim().toLowerCase();
  if (!key) return categories;

  const out: ResolvedCategory[] = [];

  for (const cat of categories) {
    const catHit = (cat.name + ' ' + cat.description).toLowerCase().indexOf(key) !== -1;
    const items: ResolvedItem[] = [];

    for (const item of cat.items) {
      if (catHit) {
        items.push(item);
        continue;
      }
      const selfHit = (item.name + ' ' + item.description).toLowerCase().indexOf(key) !== -1;
      /* 命中课件名时保留它全部章节，便于直接浏览 */
      if (selfHit) {
        items.push(cloneItem(item, item.nodes, item.nodes.length > 0));
        continue;
      }
      const sub = filterNodes(item.nodes, key);
      if (!sub.hit) continue;
      items.push(cloneItem(item, sub.nodes, true));
    }

    if (items.length > 0) {
      out.push({
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        order: cat.order,
        items: items,
      });
    }
  }

  return out;
}

/** 搜索状态下需要自动展开的节点 id（课件命中即展开整棵子树） */
export function collectExpandIds(list: ResolvedCategory[]): string[] {
  const ids: string[] = [];

  function walk(nodes: ResolvedNode[]): void {
    for (const node of nodes) {
      if (!node.hasChildren) continue;
      ids.push(node.id);
      walk(node.children);
    }
  }

  for (const cat of list) {
    for (const item of cat.items) {
      if (!item.matched) continue;
      if (item.nodes.length > 0) ids.push(item.id);
      walk(item.nodes);
    }
  }

  return ids;
}

/** 统计命中页面数：优先数节点页面，没有命中节点时才数课件主页 */
export function countMatchedPages(list: ResolvedCategory[]): number {
  let n = 0;

  function count(nodes: ResolvedNode[]): number {
    let sum = 0;
    for (const node of nodes) {
      if (node.openable) sum += 1;
      sum += count(node.children);
    }
    return sum;
  }

  for (const cat of list) {
    for (const item of cat.items) {
      const nodePages = count(item.nodes);
      /* item.src 通常就是某个节点的页面，不重复计数 */
      if (nodePages > 0) n += nodePages;
      else if (item.src) n += 1;
    }
  }
  return n;
}

export interface SearchResult {
  categories: ResolvedCategory[];
  /** 命中的课件数 */
  itemCount: number;
  /** 命中的页面数 */
  pageCount: number;
  /** 搜索期需要自动展开的节点 id（临时态，不写回 localStorage） */
  expandIds: string[];
}

function countOpenable(nodes: ResolvedNode[]): number {
  let sum = 0;
  for (const node of nodes) {
    if (node.openable) sum += 1;
    sum += countOpenable(node.children);
  }
  return sum;
}

function collectChildIds(nodes: ResolvedNode[], out: string[]): void {
  for (const node of nodes) {
    if (!node.hasChildren) continue;
    out.push(node.id);
    collectChildIds(node.children, out);
  }
}

/**
 * 搜索一次算完：过滤结果 + 命中课件数 + 命中页数 + 自动展开名单。
 *
 * 原来是三次独立遍历（filterCategories / countMatchedPages / collectExpandIds），
 * 而且每次击键都跑一遍。合并后负责计数的只剩一次递归，
 * 防抖则由调用方（App）控制。
 */
export function searchCategories(keyword: string): SearchResult {
  const filtered = filterCategories(keyword);
  if (!keyword.trim()) {
    return { categories: filtered, itemCount: 0, pageCount: 0, expandIds: [] };
  }

  let itemCount = 0;
  let pageCount = 0;
  const expandIds: string[] = [];

  for (const cat of filtered) {
    for (const item of cat.items) {
      itemCount += 1;
      const pages = countOpenable(item.nodes);
      if (pages > 0) pageCount += pages;
      else if (item.src) pageCount += 1;

      /* 命中课件时展开它整棵子树，方便直接看到章节 */
      if (item.matched) {
        if (item.nodes.length > 0) expandIds.push(item.id);
        collectChildIds(item.nodes, expandIds);
      }
    }
  }

  return { categories: filtered, itemCount: itemCount, pageCount: pageCount, expandIds: expandIds };
}
