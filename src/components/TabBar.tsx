import React, { useCallback, useEffect, useRef } from 'react';
import { Icon } from '../lib/icons';
import type { OpenTab } from '../types';

/** 激活标签与可视边界之间至少留出的呼吸位 */
const SCROLL_PAD = 12;
/** 侧栏展开/收起有 250ms 宽度过渡，等它走完再判断可视范围 */
const SIDEBAR_SETTLE_MS = 280;

interface TabBarProps {
  tabs: OpenTab[];
  activeId: string;
  collapsed: boolean;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onExpand: () => void;
}

export function TabBar(props: TabBarProps): React.ReactElement {
  const barRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});

  /**
   * 把激活标签滚进可视范围。
   *
   * 位置用「矩形差 + scrollLeft」算，不用 offsetLeft ——
   * .tabbar 没有 position，offsetParent 会一路找到 body，
   * offsetLeft 里会混进侧栏宽度，横竖都是错的。
   *
   * 只保证「露出 + 12px 边距」，不做居中：课堂场景标签本来就不多，
   * 居中会让列表每次切换都整体跳动。
   */
  const followActive = useCallback(function () {
    const bar = barRef.current;
    const tab = tabRefs.current[props.activeId];
    if (!bar || !tab) return;

    const barRect = bar.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    /* 标签在滚动内容坐标系里的左右边界 */
    const contentLeft = tabRect.left - barRect.left + bar.scrollLeft;
    const contentRight = contentLeft + tabRect.width;
    const viewLeft = bar.scrollLeft;
    const viewRight = viewLeft + bar.clientWidth;

    if (contentLeft - SCROLL_PAD < viewLeft) {
      bar.scrollTo({ left: Math.max(0, contentLeft - SCROLL_PAD), behavior: 'smooth' });
    } else if (contentRight + SCROLL_PAD > viewRight) {
      bar.scrollTo({ left: contentRight + SCROLL_PAD - bar.clientWidth, behavior: 'smooth' });
    }
  }, [props.activeId]);

  /* 激活项或标签数量变化：等这一帧渲染完再量 */
  useEffect(() => {
    const timer = window.setTimeout(followActive, 0);
    return function () {
      window.clearTimeout(timer);
    };
  }, [followActive, props.tabs.length]);

  /* 侧栏展开/收起会改变标签栏宽度：等宽度过渡结束再补一次 */
  useEffect(() => {
    const timer = window.setTimeout(followActive, SIDEBAR_SETTLE_MS);
    return function () {
      window.clearTimeout(timer);
    };
  }, [followActive, props.collapsed]);

  return (
    <div className="tabbar" ref={barRef}>
      {props.collapsed ? (
        <button
          type="button"
          className="expand-btn"
          onClick={props.onExpand}
          title="展开导航栏"
          aria-label="展开导航栏"
        >
          <Icon name="ChevronRight" size={14} />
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
