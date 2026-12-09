import React from 'react';
import { Icon } from '../lib/icons';
import { BRAND_ICON } from '../lib/brandIcon';
import { CategoryGroup } from './CategoryGroup';
import type { OpenTarget } from './ItemNode';
import type { ResolvedCategory } from '../lib/resources';
import type { ThemeName } from '../types';

interface SidebarProps {
  categories: ResolvedCategory[];
  keyword: string;
  onKeywordChange: (value: string) => void;
  theme: ThemeName;
  /** 参数是主题按钮元素：圆形扩散的圆心取它，取不到就退化为直接切 */
  onToggleTheme: (origin?: HTMLElement | null) => void;
  collapsed: boolean;
  /** 窄屏抽屉是否打开（宽屏恒为 false，CSS 里 .sidebar--open 只在窄屏生效） */
  drawerOpen: boolean;
  onCollapse: () => void;
  activeId: string | null;
  /** 当前滚动到的章节节点 id（cat/item/anchor） */
  currentNodeId: string | null;
  expandedIds: Record<string, boolean>;
  onToggleNode: (id: string) => void;
  onOpen: (target: OpenTarget) => void;
  totalItems: number;
  totalPages: number;
  totalCategories: number;
  matchCount: number;
  matchPages: number;
}

export function Sidebar(props: SidebarProps): React.ReactElement {
  const searching = props.keyword.trim() !== '';

  return (
    <aside
      className={
        'sidebar' +
        (props.collapsed ? ' sidebar--collapsed' : '') +
        (props.drawerOpen ? ' sidebar--open' : '')
      }
    >
      <div className="sidebar__scroll">
        <header className="sidebar__head">
          <div className="head-row">
            <div className="sidebar__brand">
              <img
                className="brand-icon sidebar__brand-icon"
                src={BRAND_ICON}
                alt=""
                aria-hidden="true"
              />
              <div className="sidebar__titles">
                <h1 className="sidebar__title">交互式课件</h1>
                <p className="sidebar__subtitle">实用工具导航</p>
              </div>
            </div>
            <div className="tool-group">
              <button
                type="button"
                className="tool-btn"
                /* 圆形揭示靠它取圆心：课件 iframe 主动切主题时也用它当原点 */
                data-theme-toggle=""
                onClick={(event) => props.onToggleTheme(event.currentTarget)}
                title={props.theme === 'dark' ? '切换到白昼' : '切换到黑夜'}
                aria-label={props.theme === 'dark' ? '切换到白昼' : '切换到黑夜'}
              >
                {/* Sun / Moon 叠放交叉旋切：切换时不重建 DOM，不会闪 */}
                <span className="tool-btn__icons" aria-hidden="true">
                  <span className={'tool-btn__icon' + (props.theme === 'light' ? ' tool-btn__icon--on' : '')}>
                    <Icon name="Moon" size={14} />
                  </span>
                  <span className={'tool-btn__icon' + (props.theme === 'dark' ? ' tool-btn__icon--on' : '')}>
                    <Icon name="Sun" size={14} />
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="tool-btn"
                onClick={props.onCollapse}
                title="收起导航栏"
                aria-label="收起导航栏"
              >
                <Icon name="ChevronLeft" size={14} />
              </button>
            </div>
          </div>

          <div className="sidebar__stat">
            {searching
              ? '检出 ' + props.matchCount + ' 个课件 · ' + props.matchPages + ' 个页面'
              : '共 ' + props.totalItems + ' 个课件 · ' + props.totalPages + ' 个页面'}
          </div>

          <div className="search">
            <input
              type="text"
              className="search__input"
              value={props.keyword}
              onChange={(event) => props.onKeywordChange(event.target.value)}
              placeholder="搜索课件 / 章节..."
              spellCheck={false}
            />
          </div>
        </header>

        {props.categories.map((category) => (
          <CategoryGroup
            key={category.slug}
            category={category}
            activeId={props.activeId}
            currentNodeId={props.currentNodeId}
            expandedIds={props.expandedIds}
            onToggle={props.onToggleNode}
            onOpen={props.onOpen}
          />
        ))}

        {props.categories.length === 0 ? <p className="empty-result">没有相合的课件</p> : null}
      </div>
    </aside>
  );
}
