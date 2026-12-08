import { useCallback, useState } from 'react';
import type { OpenTab } from '../types';

export const HOME_TAB: OpenTab = {
  id: '__home__',
  title: '首页',
  src: '',
  closable: false,
  isHome: true,
};

export function useTabs() {
  const [tabs, setTabs] = useState<OpenTab[]>([HOME_TAB]);
  const [activeId, setActiveId] = useState<string>(HOME_TAB.id);

  const activate = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  /* 同一个资源只开一次：已存在就切过去 */
  const open = useCallback(
    (tab: OpenTab) => {
      const exists = tabs.some((t) => t.id === tab.id);
      if (!exists) {
        setTabs(tabs.concat([tab]));
      }
      setActiveId(tab.id);
    },
    [tabs]
  );

  /* 关闭后激活相邻标签；首页不可关 */
  const close = useCallback(
    (id: string) => {
      const index = tabs.findIndex((t) => t.id === id);
      if (index < 0 || !tabs[index].closable) return;

      const nextTabs = tabs.slice(0, index).concat(tabs.slice(index + 1));
      setTabs(nextTabs);

      if (activeId === id) {
        const fallback = nextTabs[Math.min(index, nextTabs.length - 1)];
        setActiveId(fallback ? fallback.id : HOME_TAB.id);
      }
    },
    [tabs, activeId]
  );

  return { tabs, activeId, activate, open, close };
}
