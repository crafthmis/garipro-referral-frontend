'use client';

import React from 'react';
import StatCard, { StatCardProps } from './StatCard';
import styles from './StatCard.module.css';

export interface StatCardItem extends Omit<StatCardProps, 'orientation'> {
  key?: string;
}

export interface StatCardGridProps {
  items: StatCardItem[];
  orientation?: 'horizontal' | 'vertical' | 'compact';
  /** Minimum column width before the horizontal grid wraps a card to the next row. Ignored for 'compact'. */
  minColumnWidth?: string;
  /** Escape hatch for callers whose surrounding layout doesn't already provide spacing via flex gap. */
  style?: React.CSSProperties;
  className?: string;
}

function wrapperClassFor(orientation: 'horizontal' | 'vertical' | 'compact'): keyof typeof styles {
  if (orientation === 'vertical') return 'stack';
  if (orientation === 'compact') return 'compactRow';
  return 'grid';
}

export default function StatCardGrid({
  items,
  orientation = 'horizontal',
  minColumnWidth = '190px',
  style,
  className,
}: StatCardGridProps) {
  const wrapperStyle = {
    ...(orientation === 'horizontal' ? ({ '--stat-min-col': minColumnWidth } as React.CSSProperties) : {}),
    ...style,
  };
  const wrapperClass = `${styles[wrapperClassFor(orientation)]} ${className ?? ''}`.trim();

  return (
    <div className={wrapperClass} style={wrapperStyle}>
      {items.map((item, index) => (
        <StatCard key={item.key ?? item.label ?? index} orientation={orientation} {...item} />
      ))}
    </div>
  );
}
