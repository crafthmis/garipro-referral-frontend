'use client';

import React, { ReactNode } from 'react';
import Ribbon, { type RibbonTone } from '@/components/common/Ribbon';
import styles from './StatCard.module.css';

export type StatCardVariant = 'neutral' | 'green' | 'gold' | 'orange' | 'red';

/** The variant colour of a horizontal card is an edge Ribbon; the card's label is its text fact. */
const VARIANT_TONE: Record<StatCardVariant, RibbonTone> = {
  neutral: 'neutral',
  green: 'success',
  gold: 'highlight',
  orange: 'warning',
  red: 'danger',
};

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: React.ElementType;
  variant?: StatCardVariant;
  /** Short supporting line under the value, e.g. "awaiting your review". */
  hint?: string;
  /** Extra content below the label/hint, e.g. SignsList's category swatch row. */
  children?: ReactNode;
  /**
   * horizontal = full card w/ icon badge (the dashboard look). vertical =
   * stacked sidebar rows w/ small icon badge. compact = tight inline chip
   * for a stat widget that shares a row with other controls (e.g. a search
   * bar) -- no icon badge, regardless of whether `icon` is passed.
   */
  orientation?: 'horizontal' | 'vertical' | 'compact';
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  variant = 'neutral',
  hint,
  children,
  orientation = 'horizontal',
}: StatCardProps) {
  const isVertical = orientation === 'vertical';
  const isCompact = orientation === 'compact';
  const cardClass = `${isCompact ? styles.chip : isVertical ? styles.row : styles.card} ${styles[`variant-${variant}`]}`;

  if (isCompact) {
    return (
      <div className={cardClass}>
        <span className={styles.value}>{value}</span>
        <span className={styles.label}>{label}</span>
      </div>
    );
  }

  return (
    <div className={cardClass}>
      {/* Colour only: the label is written out as text below, so the stripe is hidden from screen readers. */}
      {!isVertical && (
        <span aria-hidden="true">
          <Ribbon tone={VARIANT_TONE[variant]} position="edge">{label}</Ribbon>
        </span>
      )}
      {Icon && (
        <div className={styles.iconBadge}>
          <Icon size={isVertical ? 13 : 18} />
        </div>
      )}
      <div className={styles.body}>
        {isVertical && <p className={styles.label}>{label}</p>}
        <p className={styles.value}>{value}</p>
        {!isVertical && <p className={styles.label}>{label}</p>}
        {hint && <p className={styles.hint}>{hint}</p>}
        {children && <div className={styles.extra}>{children}</div>}
      </div>
    </div>
  );
}
