import React, { memo } from 'react';
import { Icon } from '../lib/icons';
import { useUnfold } from '../hooks/useUnfold';
import type { ResolvedItem, ResolvedNode } from '../lib/resources';

export type OpenTarget = ResolvedItem | ResolvedNode;

/** 与 CSS 的 --dur-3(260ms) 对齐：收起动画播完再卸载子树 */
const UNFOLD_MS = 260;

interface TreeProps {
  activeId: string | null;
  /** 当前滚动到的章节节点 id */
  currentNodeId?: string | null;
  /** 已合并「手动展开」与「搜索临时展开」的最终展开态 */
  expandedIds: Record<string, boolean>;
  onToggle: (id: string) => void;
  onOpen: (target: OpenTarget) => void;
}

interface ArrowProps {
  hasChildren: boolean;
  expanded: boolean;
  label: string;
  onToggle: () => void;
}

/** 箭头只负责展开/收起，绝不触发打开 */
function Arrow(props: ArrowProps): React.ReactElement {
  if (!props.hasChildren) {
    return <span className="card__arrow card__arrow--empty" aria-hidden="true" />;
  }
  return (
    <button
      type="button"
      className="card__arrow"
      aria-label={props.expanded ? '收起 ' + props.label : '展开 ' + props.label}
      aria-expanded={props.expanded}
      title={props.expanded ? '收起子目录' : '展开子目录'}
      onClick={(event) => {
        event.stopPropagation();
        props.onToggle();
      }}
    >
      {/* 图标固定是 ChevronRight，靠 CSS 旋转 90° 表示展开：
          换图标会让 DOM 重建、看起来「闪一下」，旋转是连续过渡。 */}
      <span className={'card__arrow-icon' + (props.expanded ? ' card__arrow-icon--on' : '')}>
        <Icon name="ChevronRight" size={12} />
      </span>
    </button>
  );
}

interface NodeRowProps extends TreeProps {
  node: ResolvedNode;
}

/**
 * memo：切主题时 Sidebar 会重渲染，但本节点的 props 一个都没变，
 * 直接跳过整棵子树的 diff —— 这是昼夜切换不掉帧的前提。
 */
const NodeRow = memo(function NodeRow(props: NodeRowProps): React.ReactElement {
  const node = props.node;
  const expanded = props.expandedIds[node.id] === true;
  const isOpen = props.activeId === node.id;
  const isCurrent = !!props.currentNodeId && props.currentNodeId === node.id;
  const disabled = !node.openable;
  const tip =
    node.name +
    (node.description ? ' · ' + node.description : '') +
    (node.missingEntry ? '（页面文件不存在）' : disabled ? '（分组节点）' : '');

  const unfold = useUnfold(expanded && node.hasChildren, UNFOLD_MS);

  return (
    <div className="tree-node">
      <div
        className={
          'card card--node' +
          (isOpen ? ' card--open' : '') +
          (isCurrent ? ' card--current' : '') +
          (disabled ? ' card--disabled' : '') +
          (node.matched ? ' card--match' : '')
        }
        title={tip}
      >
        <span className="card__stripe" />
        <Arrow
          hasChildren={node.hasChildren}
          expanded={expanded}
          label={node.name}
          onToggle={() => props.onToggle(node.id)}
        />
        <button
          type="button"
          className="card__main"
          onClick={() => {
            if (node.openable) props.onOpen(node);
            else if (node.hasChildren) props.onToggle(node.id);
          }}
          tabIndex={disabled && !node.hasChildren ? -1 : 0}
        >
          <span className="card__icon">
            <Icon name={node.hasChildren && !node.openable ? 'FolderTree' : node.icon} size={13} />
          </span>
          <span className="card__body">
            <span className="card__name">{node.name}</span>
            {node.description ? <span className="card__desc">{node.description}</span> : null}
          </span>
        </button>
      </div>

      {unfold.mounted ? (
        <div className="tree-children" ref={unfold.ref}>
          {node.children.map((child) => (
            <NodeRow
              key={child.id}
              node={child}
              activeId={props.activeId}
              currentNodeId={props.currentNodeId}
              expandedIds={props.expandedIds}
              onToggle={props.onToggle}
              onOpen={props.onOpen}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
});

interface ItemRowProps extends TreeProps {
  item: ResolvedItem;
}

export const ItemRow = memo(function ItemRow(props: ItemRowProps): React.ReactElement {
  const item = props.item;
  const expanded = props.expandedIds[item.id] === true;
  const isOpen = props.activeId === item.id;
  const hasChildren = item.nodes.length > 0;
  const canOpen = item.src !== '';
  const tip = item.name + (item.description ? ' · ' + item.description : '');

  const unfold = useUnfold(expanded && hasChildren, UNFOLD_MS);

  return (
    <div className="tree-item">
      <div
        className={
          'card' + (isOpen ? ' card--open' : '') + (item.matched ? ' card--match' : '')
        }
        title={tip}
      >
        <span className="card__stripe" />
        <Arrow
          hasChildren={hasChildren}
          expanded={expanded}
          label={item.name}
          onToggle={() => props.onToggle(item.id)}
        />
        <button
          type="button"
          className="card__main"
          onClick={() => {
            if (canOpen) props.onOpen(item);
            else if (hasChildren) props.onToggle(item.id);
          }}
          tabIndex={!canOpen && !hasChildren ? -1 : 0}
        >
          <span className="card__icon">
            <Icon name={item.icon} size={15} />
          </span>
          <span className="card__body">
            <span className="card__name">{item.name}</span>
            {item.description ? <span className="card__desc">{item.description}</span> : null}
          </span>
          {item.pageCount > 1 ? <span className="card__count">{item.pageCount}</span> : null}
        </button>
      </div>

      {unfold.mounted ? (
        <div className="tree-children" ref={unfold.ref}>
          {item.nodes.map((node) => (
            <NodeRow
              key={node.id}
              node={node}
              activeId={props.activeId}
              currentNodeId={props.currentNodeId}
              expandedIds={props.expandedIds}
              onToggle={props.onToggle}
              onOpen={props.onOpen}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
});
