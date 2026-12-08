import React from 'react';
import { Icon } from '../lib/icons';
import type { ResolvedItem } from '../lib/resources';

interface ResourceCardProps {
  item: ResolvedItem;
  isOpen: boolean;
  onOpen: (item: ResolvedItem) => void;
}

export function ResourceCard(props: ResourceCardProps): React.ReactElement {
  const item = props.item;
  const hasSource = item.src !== '';
  const tip = item.name + (item.description ? ' · ' + item.description : '');

  return (
    <button
      type="button"
      className={'card' + (props.isOpen ? ' card--open' : '')}
      onClick={() => props.onOpen(item)}
      title={hasSource ? tip : tip + '（尚未配置内容源）'}
    >
      <span className="card__stripe" />
      <span className="card__icon">
        <Icon name={item.icon} size={15} />
      </span>
      <span className="card__body">
        <span className="card__name">{item.name}</span>
        {item.description ? <span className="card__desc">{item.description}</span> : null}
      </span>
    </button>
  );
}
