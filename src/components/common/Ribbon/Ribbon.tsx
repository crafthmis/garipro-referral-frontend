'use client';

import React, { useEffect, useRef, useState } from 'react';
import styles from './Ribbon.module.css';

export type RibbonTone = 'neutral' | 'brand' | 'highlight' | 'success' | 'info' | 'warning' | 'danger';
export type RibbonPosition = 'inline' | 'top' | 'corner-end' | 'corner-start' | 'edge';
export type RibbonSize = 'sm' | 'md';
export type RibbonVariant = 'soft' | 'solid';

export interface RibbonProps {
  tone: RibbonTone;
  /** Where the ribbon sits on the card. inline is the default. */
  position?: RibbonPosition;
  size?: RibbonSize;
  /** soft for inline, solid for every other position unless set. */
  variant?: RibbonVariant;
  /** Optional icon (lucide, 11px at sm, 13px at md). Decorative: it is hidden from screen readers. */
  icon?: React.ReactNode;
  /** Tooltip text. Set automatically to the full label when the label is cut by an ellipsis. */
  title?: string;
  className?: string;
  children: React.ReactNode;
}

const TONES: Record<RibbonTone, string> = {
  neutral: styles['tone-neutral'],
  brand: styles['tone-brand'],
  highlight: styles['tone-highlight'],
  success: styles['tone-success'],
  info: styles['tone-info'],
  warning: styles['tone-warning'],
  danger: styles['tone-danger'],
};

const CORNER_LABEL_MAX = 16;

/** Distance (rem) from the card corner to the band's centre line that leaves room for a label of this length. */
function cornerReach(length: number): number {
  const textWidth = length * 0.525; // rem: 0.625rem bold capitals plus letter spacing
  return Math.max(3.17, (textWidth + 0.4) / Math.SQRT2 + 0.6);
}
const isDev = process.env.NODE_ENV !== 'production';

function warn(message: string): void {
  if (isDev) console.warn(`[Ribbon] ${message}`);
}

/** The label as plain text, or '' when children is not a string or number. */
function textOf(children: React.ReactNode): string {
  return typeof children === 'string' || typeof children === 'number' ? String(children).trim() : '';
}

export default function Ribbon({
  tone,
  position = 'inline',
  size = 'sm',
  variant,
  icon,
  title,
  className = '',
  children,
}: RibbonProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);

  const isCorner = position === 'corner-end' || position === 'corner-start';
  const exclusive = isCorner || position === 'top';
  const label = textOf(children);

  // Only the seven tones exist. A value that slips past the types falls back to neutral.
  const safeTone: RibbonTone = tone in TONES ? tone : 'neutral';
  if (safeTone !== tone) warn(`unknown tone "${String(tone)}", using neutral`);
  if (position === 'edge' && !label) warn('an edge ribbon needs a text label (a string) so the fact is readable');
  if (isCorner && label.length > CORNER_LABEL_MAX) {
    warn(`corner label "${label}" is ${label.length} characters; keep it to ${CORNER_LABEL_MAX} or fewer`);
  }

  // One corner or top ribbon per card: count exclusive siblings under the same parent.
  useEffect(() => {
    if (!isDev || !exclusive) return;
    const el = rootRef.current;
    const host = isCorner ? el?.parentElement : el;
    const card = host?.parentElement;
    if (card && card.querySelectorAll(':scope > [data-rb-exclusive]').length > 1) {
      warn('more than one corner or top ribbon on the same card');
    }
  }, [exclusive, isCorner]);

  // When the ellipsis cuts the label, expose the full text as the tooltip.
  useEffect(() => {
    const el = labelRef.current;
    if (!el || position === 'edge') return;
    const measure = () => setCut(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children, position]);

  const resolvedVariant: RibbonVariant = variant ?? (position === 'inline' ? 'soft' : 'solid');
  const classes = [
    styles.rb,
    TONES[safeTone],
    resolvedVariant === 'soft' ? styles.soft : styles.solid,
    size === 'md' ? styles.sizeMd : '',
    position === 'top' ? styles.top : '',
    isCorner ? styles.corner : '',
    position === 'edge' ? styles.edge : '',
    className,
  ].filter(Boolean).join(' ');

  const tip = title ?? (cut && label ? label : undefined);
  const body = (
    <span ref={rootRef} className={classes} title={tip} data-rb-exclusive={position === 'top' ? '' : undefined}>
      {icon ? <span className={styles.icon} aria-hidden="true">{icon}</span> : null}
      <span ref={labelRef} className={styles.label}>{children}</span>
    </span>
  );

  if (!isCorner) return body;
  return (
    <span
      className={`${styles.clip} ${position === 'corner-end' ? styles.clipEnd : styles.clipStart}`}
      style={{ '--rb-c': `${cornerReach(label.length).toFixed(2)}rem` } as React.CSSProperties}
      data-rb-exclusive=""
    >
      {body}
    </span>
  );
}
