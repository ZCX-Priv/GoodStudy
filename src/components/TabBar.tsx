import React, { useCallback, useEffect, useRef } from 'react';
import { Icon } from '../lib/icons';
import type { OpenTab } from '../types';

/** 激活标签与可视边界之间至少留出的呼吸位 */
const SCROLL_PAD = 12;
/** 按下后移动超过这个距离才算「拖标签」，否则仍然是一次点击 */
const DRAG_THRESHOLD = 4;
/** 跟随动画时长：短到不拖油，长到看得出是在滑 */
const FOLLOW_MS = 160;

/** 系统开了「减少动态效果」就不动画（无障碍要求，docs/01-tokens.md §9） */
function prefersReducedMotion(): boolean {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

interface TabBarProps {
  tabs: OpenTab[];
  activeId: string;
  collapsed: boolean;
  /** 窄屏（= 侧栏是抽屉）：决定展开按钮用哪个图标 */
  narrow: boolean;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onExpand: () => void;
}

/**
 * 横栏标签栏。
 *
 * 跟随规则与浏览器一致：**最小露边** —— 激活项只要完整可见就一动不动，
 * 一旦被切到视口外，就滚到「刚好露出 + 12px 呼吸位」，不做居中
 * （居中会让整条标签在每次切换时滑一下，课堂上更晃眼）。
 *
 * 三个关键点，缺一个就会出现「标签停在原地不跟」：
 *  1. 位置用「矩形差 + scrollLeft」算，不用 offsetLeft —— .tabbar 没有 position，
 *     offsetParent 会一路找到 body，offsetLeft 里会混进侧栏宽度。
 *  2. 「承诺目标」必须记下来（pendingLeft）。平滑滚动途中读 scrollLeft 得到的是
 *     动画中间值，拿它当视图左边界会算出「已经露出来了」而直接放弃滚动。
 *  3. 触发源不能只是 activeId —— 侧栏折叠、窗口缩放、横竖屏都会改变容器宽度，
 *     由 ResizeObserver 兜住（Chrome 64+，符合 Chrome 80 约束），不再靠魔法定时器。
 */
export function TabBar(props: TabBarProps): React.ReactElement {
  const barRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});
  /** 已经承诺但可能还在动画中的 scrollLeft；null = 没有在飞的滚动 */
  const pendingLeft = useRef<number | null>(null);
  /** 拖拽状态 */
  const drag = useRef<{ pointerId: number; startX: number; startLeft: number; moved: boolean } | null>(null);
  /** 拖拽结束后要吞掉的那一次 click */
  const swallowClick = useRef(false);
  /** 吞 click 的窗口期定时器（浏览器合成 click 可能不来，不能永久吞） */
  const swallowTimer = useRef(0);
  /** 跟随动画的 rAF 句柄 */
  const animRaf = useRef(0);
  /** 落地兜底定时器：动画被环境节流（后台窗口/关动画的浏览器）时也能到位 */
  const landTimer = useRef(0);

  /**
   * 自己算一遍缓动，不用 scrollTo({behavior:'smooth'})。
   *
   * 实测原因：在关掉动画的浏览器/自动化环境里，`scrollTo` 的 smooth 会变成**空操作**
   * —— scrollLeft 一动不动，用户看到的就是「标签傻站着」。rAF 逐帧赋值不依赖
   * 浏览器平滑滚动开关，走到哪一步都是确定的。
   */
  const animateTo = useCallback(function (bar: HTMLDivElement, from: number, to: number) {
    if (animRaf.current) window.cancelAnimationFrame(animRaf.current);
    if (landTimer.current) window.clearTimeout(landTimer.current);

    if (from === to || prefersReducedMotion()) {
      bar.scrollLeft = to;
      animRaf.current = 0;
      return;
    }

    const start = Date.now();
    function step() {
      const p = Math.min(1, (Date.now() - start) / FOLLOW_MS);
      /* ease-out 三次方：开头快、结尾稳，和浏览器标签条的手感一致 */
      const eased = 1 - Math.pow(1 - p, 3);
      bar.scrollLeft = from + (to - from) * eased;
      if (p < 1) {
        animRaf.current = window.requestAnimationFrame(step);
      } else {
        animRaf.current = 0;
      }
    }
    animRaf.current = window.requestAnimationFrame(step);

    /* 落地兜底：rAF 在后台窗口/被节流的渲染环境里可能几百毫秒才跑一帧，
       那样标签会「好像没跟」直到下一帧。这里用定时器兼一道 —— 已到位则什么也不做。 */
    landTimer.current = window.setTimeout(function () {
      landTimer.current = 0;
      if (Math.abs(bar.scrollLeft - to) > 1) bar.scrollLeft = to;
    }, FOLLOW_MS + 80);
  }, []);

  const followActive = useCallback(
    function (smooth: boolean) {
      const bar = barRef.current;
      const tab = tabRefs.current[props.activeId];
      if (!bar || !tab) return;
      /* 收起态的瞬时测量会得到 0 宽，算出来的是脏值，直接跳过 */
      if (bar.clientWidth === 0) return;

      const barRect = bar.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      /* 内容坐标系里的左边界：一定用真实 scrollLeft 反推，不能用承诺值 */
      const contentLeft = tabRect.left - barRect.left + bar.scrollLeft;
      const contentRight = contentLeft + tabRect.width;
      /* 视图边界取「承诺目标」：动画没跑完时它就是最终会停的位置 */
      const viewLeft = pendingLeft.current === null ? bar.scrollLeft : pendingLeft.current;
      const viewRight = viewLeft + bar.clientWidth;

      let next = viewLeft;
      if (contentLeft - SCROLL_PAD < viewLeft) {
        next = contentLeft - SCROLL_PAD;
      } else if (contentRight + SCROLL_PAD > viewRight) {
        next = contentRight + SCROLL_PAD - bar.clientWidth;
      } else {
        return;
      }

      const maxLeft = Math.max(0, bar.scrollWidth - bar.clientWidth);
      next = Math.max(0, Math.min(next, maxLeft));

      /* 目标与当前位置几乎相同：只更新承诺值，不再发一次 scrollTo */
      if (Math.abs(next - bar.scrollLeft) < 1) {
        pendingLeft.current = next;
        return;
      }

      const startLeft = bar.scrollLeft;
      pendingLeft.current = next;

      /* 尺寸连续变化（侧栏折叠/窗口缩放）用即时定位：一帧一帧滑反而像抖动 */
      if (!smooth) {
        if (animRaf.current) window.cancelAnimationFrame(animRaf.current);
        if (landTimer.current) window.clearTimeout(landTimer.current);
        animRaf.current = 0;
        landTimer.current = 0;
        bar.scrollLeft = next;
        return;
      }

      animateTo(bar, startLeft, next);
    },
    [props.activeId, animateTo]
  );

  /* 激活项或标签数量变化：等这一帧渲染完再量 */
  useEffect(
    function () {
      const raf = window.requestAnimationFrame(function () {
        followActive(true);
      });
      return function () {
        window.cancelAnimationFrame(raf);
      };
    },
    [followActive, props.tabs.length]
  );

  /* 容器宽度变化：侧栏折叠、窗口缩放、横竖屏、滚动条出现，全部走这一条 */
  useEffect(function () {
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === 'undefined') return;

    let raf = 0;
    const observer = new ResizeObserver(function () {
      if (raf) return;
      raf = window.requestAnimationFrame(function () {
        raf = 0;
        /* 尺寸连续变化（折叠动画）期间用即时定位，避免排一队平滑动画互相打架 */
        followActive(false);
      });
    });
    observer.observe(bar);

    return function () {
      if (raf) window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [followActive]);

  /* 后台标签页里 ResizeObserver 不会触发：回到前台补量一次 */
  useEffect(function () {
    function onVisible() {
      if (document.visibilityState === 'visible') followActive(false);
    }
    document.addEventListener('visibilitychange', onVisible);
    return function () {
      document.removeEventListener('visibilitychange', onVisible);
      if (animRaf.current) window.cancelAnimationFrame(animRaf.current);
    };
  }, [followActive]);

  /* 滚动落地：清掉承诺值，下一次判断重新以真实位置为准 */
  useEffect(function () {
    const bar = barRef.current;
    if (!bar) return;
    function onScroll() {
      const target = pendingLeft.current;
      if (target !== null && Math.abs(bar!.scrollLeft - target) < 1) pendingLeft.current = null;
    }
    bar.addEventListener('scroll', onScroll, { passive: true } as AddEventListenerOptions);
    return function () {
      bar.removeEventListener('scroll', onScroll);
    };
  }, []);

  /* 滚轮：在标签条上滚动 = 横向翻标签（Chrome 桌面端的习惯动作） */
  useEffect(function () {
    const bar = barRef.current;
    if (!bar) return;

    function onWheel(event: WheelEvent) {
      if (event.ctrlKey) return; /* 留给浏览器缩放 */
      if (bar!.scrollWidth <= bar!.clientWidth) return; /* 没得翻就别抢滚轮 */

      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (delta === 0) return;

      event.preventDefault();
      pendingLeft.current = null;
      if (animRaf.current) window.cancelAnimationFrame(animRaf.current);
      animRaf.current = 0;
      bar!.scrollLeft += delta;
    }

    /* passive:false 才能 preventDefault，否则纵向滚轮会同时滚侧栏 */
    bar.addEventListener('wheel', onWheel, { passive: false });
    return function () {
      bar.removeEventListener('wheel', onWheel);
    };
  }, []);

  /* 按住拖动：鼠标与触屏共用 Pointer Events（Chrome 55+） */
  const onPointerDown = useCallback(function (event: React.PointerEvent<HTMLDivElement>) {
    const bar = barRef.current;
    if (!bar) return;
    /* 关闭按钮/展开按钮上的按下不是拖标签 */
    if ((event.target as HTMLElement).closest('.tab__close, .expand-btn')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startLeft: bar.scrollLeft,
      moved: false,
    };
    pendingLeft.current = null;
    if (animRaf.current) window.cancelAnimationFrame(animRaf.current);
    animRaf.current = 0;
  }, []);

  const onPointerMove = useCallback(function (event: React.PointerEvent<HTMLDivElement>) {
    const bar = barRef.current;
    const state = drag.current;
    if (!bar || !state || state.pointerId !== event.pointerId) return;
    if (bar.scrollWidth <= bar.clientWidth) return;

    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) < DRAG_THRESHOLD) return;

    if (!state.moved) {
      state.moved = true;
      bar.classList.add('tabbar--dragging');
      /* 指针捕获之后，手指移出标签条也继续拖 */
      try {
        bar.setPointerCapture(event.pointerId);
      } catch (e) {
        /* 少数环境不支持捕获，忽略即可 */
      }
    }

    bar.scrollLeft = state.startLeft - dx;
  }, []);

  const endDrag = useCallback(function (event: React.PointerEvent<HTMLDivElement>) {
    const bar = barRef.current;
    const state = drag.current;
    if (!bar || !state || state.pointerId !== event.pointerId) return;

    if (state.moved) {
      bar.classList.remove('tabbar--dragging');
      /* 拖完手一松常常紧跟一次 click，会误切标签。只吞「紧跟着的那一次」：
         120ms 后无论有没有 click 到来都把标记放掉，否则后续真正的点击会被莫名吃掉。 */
      swallowClick.current = true;
      if (swallowTimer.current) window.clearTimeout(swallowTimer.current);
      swallowTimer.current = window.setTimeout(function () {
        swallowTimer.current = 0;
        swallowClick.current = false;
      }, 120);
      try {
        bar.releasePointerCapture(event.pointerId);
      } catch (e) {
        /* 已自动释放 */
      }
    }
    drag.current = null;
  }, []);

  return (
    <div
      className="tabbar"
      ref={barRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={function (event) {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        if (swallowTimer.current) {
          window.clearTimeout(swallowTimer.current);
          swallowTimer.current = 0;
        }
        event.stopPropagation();
        event.preventDefault();
      }}
    >
      {props.collapsed ? (
        <button
          type="button"
          className="expand-btn"
          onClick={props.onExpand}
          title="展开导航栏"
          aria-label="展开导航栏"
        >
          {/* 窄屏侧栏是抽屉，用「菜单」语义的图标比右箭头更直观 */}
          <Icon name={props.narrow ? 'List' : 'ChevronRight'} size={14} />
        </button>
      ) : null}

      {props.tabs.map((tab) => {
        const isActive = tab.id === props.activeId;
        return (
          <div
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            className={'tab' + (isActive ? ' tab--active' : '')}
            title={tab.title}
            onClick={() => props.onActivate(tab.id)}
          >
            <span className="tab__title">{tab.title}</span>
            {tab.closable ? (
              <button
                type="button"
                className="tab__close"
                aria-label="关闭标签页"
                onClick={(event) => {
                  event.stopPropagation();
                  props.onClose(tab.id);
                }}
              >
                <Icon name="X" size={11} />
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
