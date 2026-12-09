import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'courseware-sidebar-collapsed';

/**
 * 初始折叠态。
 *
 * 窄屏（手机 / 窄窗口）里侧栏是抽屉，一旦默认展开就会整块盖住舞台 —— 所以窄屏
 * 一律从「收起」开始，**不读 localStorage**：同一份存储可能在宽屏桌面上被写成 0，
 * 拿到手机上会变成「一进站就弹出抽屉」。
 */
function readInitial(narrow: boolean): boolean {
  if (narrow) return true;
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * 侧栏折叠态。窄屏下语义变成「抽屉是否打开」：collapsed = 抽屉关着。
 * 窄屏不落盘，避免抽屉的开合污染桌面端的偏好。
 */
export function useCollapse(narrow: boolean) {
  const [collapsed, setCollapsed] = useState<boolean>(function () {
    return readInitial(narrow);
  });

  useEffect(
    function () {
      if (narrow) return;
      try {
        localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
      } catch (e) {
        /* 忽略写入失败 */
      }
    },
    [collapsed, narrow]
  );

  /* 从宽屏缩到窄屏：抽屉先关上，别让它在缩小的瞬间盖住舞台 */
  useEffect(
    function () {
      if (narrow) setCollapsed(true);
    },
    [narrow]
  );

  const collapse = useCallback(() => setCollapsed(true), []);
  const expand = useCallback(() => setCollapsed(false), []);

  return { collapsed, collapse, expand };
}
