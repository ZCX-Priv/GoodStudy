import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * 侧栏树的展开弹出 / 收起收束。
 *
 * 为什么不能纯 CSS：
 *   - `grid-template-rows: 0fr → 1fr` 的插值要 Chrome 107，本项目锁 80；
 *   - `height: auto` 本身不可过渡；
 *   - `max-height` 估算在内容高度差异大时会「先跳一下再停」，比不做还差。
 * 所以走经典做法：量出真实高度写进 inline style，过渡结束后归位 `auto`
 * （归位 auto 是为了后续内容变化不被固定像素裁掉）。
 *
 * 收起时元素要留到动画播完才卸载，否则高度过渡没有作用对象 —— 由 mounted 控制。
 *
 * 代价：每次切换一次同步布局（scrollHeight）。侧栏一次只动一个容器，实测 < 2 ms。
 */
export function useUnfold(
  open: boolean,
  delayMs: number
): { ref: React.RefObject<HTMLDivElement>; mounted: boolean } {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState<boolean>(open);
  /* 首帧就展开的节点（刷新后仍是展开态）不该播一次展开动画 */
  const initialOpen = useRef<boolean>(open);

  /* 展开：在 paint 之前挂上，用户看不到中间的空帧 */
  useLayoutEffect(() => {
    if (open && !mounted) setMounted(true);
  }, [open, mounted]);

  /* 收起：等收束动画播完再卸载 */
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(function () {
      setMounted(false);
    }, delayMs);
    return function () {
      window.clearTimeout(timer);
    };
  }, [open, delayMs]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const ready = el.getAttribute('data-unfold') === '1';

    if (!ready) {
      el.setAttribute('data-unfold', '1');
      if (open && initialOpen.current) {
        /* 刷新后本来就是展开态：直接到位，不播动画 */
        el.style.height = 'auto';
        return;
      }
      el.style.height = '0px';
      /* 强制提交起点，transition 才有比对基准 */
      void el.offsetHeight;
      el.style.height = open ? el.scrollHeight + 'px' : '0px';
    } else {
      const from = el.getBoundingClientRect().height;
      el.style.height = from + 'px';
      void el.offsetHeight;
      el.style.height = open ? el.scrollHeight + 'px' : '0px';
    }

    if (!open) return;

    /* 展开完要把 height 归位 auto，否则后续子节点再展开会被固定像素裁掉。
       transitionend 是首选信号，但它在「过渡被打断 / 标签页被节流 / 系统开启
       减少动态效果把时长压到 0.01ms」都有可能不触发，因此再加一道定时兜底——
       这不是预防未来，是这三种情况在真实环境里都会碰到。 */
    let settled = false;
    const settle = function () {
      if (settled) return;
      settled = true;
      el.style.height = 'auto';
    };
    const timer = window.setTimeout(settle, delayMs + 60);
    el.addEventListener('transitionend', settle, { once: true });
    return function () {
      window.clearTimeout(timer);
      el.removeEventListener('transitionend', settle);
      /* 退出前也归位：下一次收起要从「真实高度」开始量，不能停在上一次的固定值 */
      settle();
    };
  }, [open, mounted]);

  return { ref: ref, mounted: mounted };
}
