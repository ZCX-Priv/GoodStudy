import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { ContentStage } from './components/ContentStage';
import { useTheme } from './hooks/useTheme';
import { useCollapse } from './hooks/useCollapse';
import { useNarrowViewport } from './hooks/useNarrowViewport';
import { useExpandedNodes } from './hooks/useExpandedNodes';
import { useTabs, HOME_TAB } from './hooks/useTabs';
import { installHostIcons } from './lib/hostIcons';
import {
  categories,
  findNode,
  findNodeByAnchor,
  firstOpenableNode,
  isResolvedItem,
  searchCategories,
  totalItemCount,
  totalPageCount,
} from './lib/resources';
import type { OpenTarget } from './components/ItemNode';
import type { ThemeName } from './types';

/** 搜索防抖：每击键全量克隆一棵树（含全部章节节点）不值得 */
const SEARCH_DEBOUNCE_MS = 120;

export default function App(): React.ReactElement {
  const { theme, toggle: toggleTheme, setTheme } = useTheme();
  /* 窄屏：侧栏是抽屉。collapsed 的语义随之变成「抽屉关着」 */
  const narrow = useNarrowViewport();
  const { collapsed, collapse, expand } = useCollapse(narrow);
  const { tabs, activeId, activate, open, close } = useTabs();
  const { manual, toggle: toggleNode, expandChain, focusLeaf } = useExpandedNodes();
  const [keyword, setKeyword] = useState('');
  /* 输入框用 keyword 即时回显，过滤用 query（防抖后的值） */
  const [query, setQuery] = useState('');
  /* 每个标签各自停在哪一章：tabId → 章节锚点 */
  const [chapterMap, setChapterMap] = useState<Record<string, string>>({});

  /* 课件 iframe 可以请求宿主在平台内打开另一个课件（如实训页里的「打开 CyberChef」）。
     用 ref 转存 handleOpen，避免 message 监听因依赖变化反复重建。 */
  const openItemRef = useRef<((id: string) => void) | null>(null);

  /* 把图标能力暴露给同源课件，只装一次 */
  useEffect(() => {
    installHostIcons();
  }, []);

  /* 宿主切主题时通知所有常驻 iframe（同源可直接访问 contentWindow） */
  useEffect(() => {
    const frames = document.querySelectorAll('iframe.stage__frame');
    Array.prototype.forEach.call(frames, (frame: HTMLIFrameElement) => {
      const win = frame.contentWindow;
      if (!win) return;
      try {
        win.postMessage({ type: 'goodstudy-theme', theme: theme }, '*');
      } catch {
        /* 跨域课件收不到，属预期 */
      }
    });
  }, [theme]);

  /* 课件 iframe → 宿主：主题回传、当前章节上报 */
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; theme?: string; anchor?: string; id?: string } | null;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'goodstudy-theme-change') {
        if (data.theme === 'dark' || data.theme === 'light') setTheme(data.theme);
        return;
      }

      if (data.type === 'goodstudy-chapter' && typeof data.anchor === 'string' && data.anchor) {
        /* iframe 不知道自己属于哪个标签，用 event.source 反查最可靠 */
        const source = event.source as Window | null;
        const frames = document.querySelectorAll('iframe.stage__frame');
        let tabId = '';
        Array.prototype.forEach.call(frames, (frame: HTMLIFrameElement) => {
          if (frame.contentWindow === source) tabId = frame.getAttribute('data-tab-id') || '';
        });
        if (!tabId) return;
        const anchor = data.anchor;
        setChapterMap((prev) => (prev[tabId] === anchor ? prev : { ...prev, [tabId]: anchor }));
        return;
      }

      /* 课件请求在平台内打开另一个条目：走与侧栏点击完全相同的路径，
         保证"一个课件一个标签"，不会弹出浏览器新标签页 */
      if (data.type === 'goodstudy-open' && typeof data.id === 'string' && data.id) {
        const requestOpen = openItemRef.current;
        if (requestOpen) requestOpen(data.id);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [setTheme]);

  /* ---------- 搜索：防抖 + 一次算完 ---------- */

  useEffect(() => {
    if (keyword === '') {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(function () {
      setQuery(keyword);
    }, SEARCH_DEBOUNCE_MS);
    return function () {
      window.clearTimeout(timer);
    };
  }, [keyword]);

  /* 过滤 + 命中课件数 + 命中页数 + 搜索期自动展开名单，一次出结果 */
  const result = useMemo(() => searchCategories(query), [query]);
  const visibleCategories = result.categories;
  const matchCount = result.itemCount;
  const matchPages = result.pageCount;

  const expandedIds = useMemo(() => {
    const out: Record<string, boolean> = {};
    for (const key in manual) {
      if (manual[key] === true) out[key] = true;
    }
    /* 搜索时的临时展开：只参与渲染，不写回 localStorage */
    const ids = result.expandIds;
    for (let i = 0; i < ids.length; i += 1) out[ids[i]] = true;
    return out;
  }, [manual, result]);

  const activeItemId = activeId === HOME_TAB.id ? null : activeId;

  /* 当前标签停在哪一章 → 对应的侧栏节点 id */
  const currentAnchor = activeItemId ? chapterMap[activeItemId] || '' : '';
  const currentNodeId = activeItemId && currentAnchor ? activeItemId + '/' + currentAnchor : null;

  const handleCloseTab = useCallback(
    (id: string) => {
      close(id);
      setChapterMap((prev) => {
        if (!(id in prev)) return prev;
        const next: Record<string, string> = {};
        for (const key in prev) {
          if (key !== id) next[key] = prev[key];
        }
        return next;
      });
    },
    [close]
  );

  /* iframe 还在加载时发出的定位消息会丢，记下来等 onLoad 再补一次 */
  const pendingAnchor = useRef<{ tabId: string; anchor: string } | null>(null);

  /** 向已打开的课件 iframe 发章节定位指令（同源可直接访问 contentWindow） */
  const sendGoto = useCallback((tabId: string, anchor: string) => {
    const frame = document.querySelector('iframe[data-tab-id="' + tabId + '"]') as HTMLIFrameElement | null;
    const win = frame ? frame.contentWindow : null;
    if (!win) return;
    try {
      win.postMessage({ type: 'goodstudy-goto', anchor: anchor }, '*');
    } catch {
      /* 跨域课件收不到，属预期 */
    }
  }, []);

  const handleOpen = useCallback(
    (target: OpenTarget) => {
      /* 点合集：优先回到该课件停过的章节，其次打开第一项；没有子节点的课件打开它自己 */
      const picked: OpenTarget =
        isResolvedItem(target) && target.nodes.length > 0
          ? findNodeByAnchor(target.nodes, chapterMap[target.id] || '') ||
            firstOpenableNode(target.nodes) ||
            target
          : target;
      if (!picked.src) return;

      const isItem = isResolvedItem(picked);
      /* 标签的语义是"一个课件"，章节是课件内部的位置 */
      const tabId = isItem ? picked.id : picked.ownerId;
      const anchor = isItem ? '' : picked.anchor;

      /* 合集条目：手风琴展开（自动收起其他分支）；非合集：只保留它的父级链 */
      if (isItem) {
        if (picked.nodes.length > 0) expandChain(picked.id);
        else focusLeaf(picked.id);
      } else if (picked.children.length > 0) {
        expandChain(picked.id);
      } else {
        focusLeaf(picked.id);
      }

      const existed = tabs.some((tab) => tab.id === tabId);
      if (existed) {
        activate(tabId);
        if (anchor) {
          pendingAnchor.current = { tabId: tabId, anchor: anchor };
          sendGoto(tabId, anchor);
        }
        /* 窄屏：选完条目就把抽屉收起来，否则舞台被盖住看不见效果 */
        if (narrow) collapse();
        return;
      }

      const owner = isItem ? null : (findNode(tabId) as { name?: string } | null);
      open({
        id: tabId,
        title: isItem ? picked.name : owner && owner.name ? owner.name : picked.name,
        /* 首次打开带上锚点，浏览器原生定位，不依赖脚本 */
        src: picked.src,
        closable: true,
        isHome: false,
      });
      if (narrow) collapse();
    },
    [open, activate, tabs, expandChain, focusLeaf, sendGoto, chapterMap, narrow, collapse]
  );

  /* 把 handleOpen 的最新引用交给 message 监听 */
  useEffect(() => {
    openItemRef.current = (id: string) => {
      const node = findNode(id) as OpenTarget | null;
      if (node) handleOpen(node);
    };
    return () => {
      openItemRef.current = null;
    };
  }, [handleOpen]);

  /* iframe 加载完成后，补发一次待定位锚点（加载中发出的消息会丢） */
  const handleTabLoad = useCallback(
    (tabId: string) => {
      const pending = pendingAnchor.current;
      if (!pending || pending.tabId !== tabId) return;
      sendGoto(tabId, pending.anchor);
      window.setTimeout(() => {
        if (pendingAnchor.current === pending) pendingAnchor.current = null;
      }, 800);
    },
    [sendGoto]
  );

  /* 抽屉打开时按 Esc 关闭（桌面调试窄屏、平板接键盘都会用到） */
  useEffect(
    function () {
      if (!narrow || collapsed) return;
      function onKey(event: KeyboardEvent) {
        if (event.key === 'Escape') collapse();
      }
      window.addEventListener('keydown', onKey);
      return function () {
        window.removeEventListener('keydown', onKey);
      };
    },
    [narrow, collapsed, collapse]
  );

  return (
    <div className="layout">
      <Sidebar
        drawerOpen={narrow && !collapsed}
        categories={visibleCategories}
        keyword={keyword}
        onKeywordChange={setKeyword}
        theme={theme}
        onToggleTheme={toggleTheme}
        collapsed={collapsed}
        onCollapse={collapse}
        activeId={activeItemId}
        currentNodeId={currentNodeId}
        expandedIds={expandedIds}
        onToggleNode={toggleNode}
        onOpen={handleOpen}
        totalItems={totalItemCount}
        totalPages={totalPageCount}
        totalCategories={categories.length}
        matchCount={matchCount}
        matchPages={matchPages}
      />

      {/* 抽屉遮罩：只有窄屏 + 抽屉打开时才可点。宽屏下 display:none，不占位 */}
      <div
        className={'sidebar-scrim' + (narrow && !collapsed ? ' sidebar-scrim--on' : '')}
        onClick={collapse}
        aria-hidden="true"
      />

      <main className="main">
        <TabBar
          tabs={tabs}
          activeId={activeId}
          collapsed={collapsed}
          narrow={narrow}
          onActivate={activate}
          onClose={handleCloseTab}
          onExpand={expand}
        />
        <ContentStage
          tabs={tabs}
          activeId={activeId}
          onTabLoad={handleTabLoad}
          theme={theme as ThemeName}
        />
      </main>
    </div>
  );
}
