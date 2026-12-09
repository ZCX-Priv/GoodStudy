import { useEffect, useState } from 'react';

/**
 * 窄屏断点。**必须与 app.css 里的 `@media (max-width: 900px)` 一致** ——
 * 一边是 CSS 把侧栏变成抽屉，一边是 JS 决定抽屉开合语义，两边不同步就会出现
 * 「抽屉样式生效但状态还以为侧栏是常驻的」这类鬼问题。
 */
export const NARROW_QUERY = '(max-width: 900px)';

function readNarrow(): boolean {
  if (!window.matchMedia) return false;
  return window.matchMedia(NARROW_QUERY).matches;
}

/**
 * 视口是否处于窄屏（手机 / 窄窗口）。
 *
 * 用途：窄屏下侧栏是抽屉，默认收起、点遮罩关闭、点条目后自动收起。
 * Chrome 80 的 MediaQueryList 还没有稳定的 addEventListener，
 * 所以两个分支都写：有 addEventListener 用新的，否则退回 addListener。
 */
export function useNarrowViewport(): boolean {
  const [narrow, setNarrow] = useState<boolean>(readNarrow);

  useEffect(function () {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(NARROW_QUERY);

    function onChange(event: MediaQueryListEvent): void {
      setNarrow(event.matches);
    }

    /* 首帧之后视口可能已经变了（旋转屏幕/拖窗口），对齐一次 */
    setNarrow(mql.matches);

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return function () {
        mql.removeEventListener('change', onChange);
      };
    }

    mql.addListener(onChange);
    return function () {
      mql.removeListener(onChange);
    };
  }, []);

  return narrow;
}
