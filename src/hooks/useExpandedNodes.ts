import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'goodstudy-expanded';

function readInitial(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, boolean> = {};
    for (const key in parsed) {
      if (parsed[key] === true) out[key] = true;
    }
    return out;
  } catch {
    return {};
  }
}

/** 数一数当前真正展开的键，用来判断「重建后的结果是否与原来一致」 */
function countTrue(record: Record<string, boolean>): number {
  let n = 0;
  for (const key in record) {
    if (record[key] === true) n += 1;
  }
  return n;
}

/**
 * 节点 id 用 / 分段：`分类/课件[/节点/...]`。
 * 前两段就是顶层课件，所以祖先链从第 2 段开始，最后一项是它自己。
 */
function chainOf(id: string): string[] {
  const parts = id.split('/');
  const out: string[] = [];
  for (let i = 2; i <= parts.length; i += 1) {
    out.push(parts.slice(0, i).join('/'));
  }
  return out;
}

/** key 是否等于 id 或位于 id 之下 */
function isSelfOrDescendant(key: string, id: string): boolean {
  return key === id || key.indexOf(id + '/') === 0;
}

function sameKeys(prev: Record<string, boolean>, next: Record<string, boolean>): boolean {
  if (countTrue(prev) !== countTrue(next)) return false;
  for (const key in next) {
    if (next[key] !== true || prev[key] !== true) return false;
  }
  return true;
}

/**
 * 用户手动展开的节点集合，语义是**手风琴**：
 * 同一时刻只展开一条链（目标 + 它的祖先），换一处展开就自动收起原来的分支。
 * 搜索时的自动展开是「临时态」，不写回这里，避免一次搜索污染用户的手动状态。
 */
export function useExpandedNodes() {
  const [manual, setManual] = useState<Record<string, boolean>>(readInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(manual));
    } catch {
      /* 忽略写入失败 */
    }
  }, [manual]);

  /** 收起 id 自身及其全部后代，祖先保持展开（返回时的视觉位置不会跳） */
  const toggle = useCallback((id: string) => {
    setManual((prev) => {
      if (prev[id] === true) {
        const next: Record<string, boolean> = {};
        for (const key in prev) {
          if (prev[key] === true && !isSelfOrDescendant(key, id)) next[key] = true;
        }
        return next;
      }
      const next: Record<string, boolean> = {};
      for (const key of chainOf(id)) next[key] = true;
      return next;
    });
  }, []);

  /** 手风琴展开：只留下 id 及其祖先链，其余分支全部收起 */
  const expandChain = useCallback((id: string) => {
    setManual((prev) => {
      const next: Record<string, boolean> = {};
      for (const key of chainOf(id)) next[key] = true;
      if (sameKeys(prev, next)) return prev;
      return next;
    });
  }, []);

  /** 点叶子条目：收起其他分支，只保留它的父级链，被点的条目仍在原位可见 */
  const focusLeaf = useCallback((id: string) => {
    setManual((prev) => {
      const chain = chainOf(id);
      const next: Record<string, boolean> = {};
      for (let i = 0; i < chain.length - 1; i += 1) next[chain[i]] = true;
      if (sameKeys(prev, next)) return prev;
      return next;
    });
  }, []);

  const expand = useCallback((id: string) => {
    setManual((prev) => {
      if (prev[id] === true) return prev;
      const next: Record<string, boolean> = {};
      for (const key in prev) next[key] = prev[key];
      next[id] = true;
      return next;
    });
  }, []);

  const collapseAll = useCallback(() => setManual({}), []);

  return { manual, toggle, expand, expandChain, focusLeaf, collapseAll };
}
