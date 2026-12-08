import React, { memo } from 'react';
import { Icon } from '../lib/icons';
import { ItemRow } from './ItemNode';
import type { OpenTarget } from './ItemNode';
import type { ResolvedCategory } from '../lib/resources';

interface CategoryGroupProps {
  category: ResolvedCategory;
  activeId: string | null;
  currentNodeId: string | null;
  expandedIds: Record<string, boolean>;
  onToggle: (id: string) => void;
  onOpen: (target: OpenTarget) => void;
}

/* memo：切主题时 Sidebar 重渲染，但本分类的 props 没变 → 整棵子树跳过 diff */
export const CategoryGroup = memo(function CategoryGroup(props: CategoryGroupProps): React.ReactElement {
  const category = props.category;

  return (
    <section className="category">
      <div className="category__head">
        <h2 className="category__title">
          <span className="category__icon">
            <Icon name={category.icon} size={14} />
          </span>
          {category.name}
        </h2>
        {category.description ? <p className="category__desc">{category.description}</p> : null}
      </div>
      <div className="card-list">
        {category.items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            activeId={props.activeId}
            currentNodeId={props.currentNodeId}
            expandedIds={props.expandedIds}
            onToggle={props.onToggle}
            onOpen={props.onOpen}
          />
        ))}
      </div>
    </section>
  );
});
