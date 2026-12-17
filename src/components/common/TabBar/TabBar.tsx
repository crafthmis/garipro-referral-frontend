'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from './TabBar.module.css';

export interface TabBarOption<T extends string> {
  value: T;
  label: string;
  /** Optional count shown as a pill; omit it when the number is not known without a request. */
  count?: number;
  /** An empty choice stays visible but cannot be picked. */
  disabled?: boolean;
}

interface Props<T extends string> {
  ariaLabel: string;
  value: T;
  options: Array<TabBarOption<T>>;
  onChange: (value: T) => void;
  className?: string;
  /** Optional ids so a panel can point back at its tab (aria-labelledby) and the tab at its panel (aria-controls). */
  tabId?: (value: T) => string;
  panelId?: (value: T) => string;
}

/** Set by a keyboard move: a tab bar that remounts after the route changes takes focus back on the tab it was moved to. */
let pendingFocus: string | null = null;

/**
 * A row of text tabs: the selected tab has a raised surface and a strong-gold underline. The row scrolls sideways
 * when it does not fit, with a fade at each edge that still has hidden tabs. Arrow keys, Home and End move between tabs.
 */
export default function TabBar<T extends string>({ ariaLabel, value, options, onChange, className = '', tabId, panelId }: Props<T>) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, options.length]);

  useEffect(() => {
    const el = rowRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (el && pendingFocus === value) {
      el.focus();
      pendingFocus = null;
    }
    measure();
  }, [value, measure]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const enabled = options.filter((o) => !o.disabled || o.value === value);
    const i = enabled.findIndex((o) => o.value === value);
    let next = i;
    if (event.key === 'ArrowRight') next = (i + 1) % enabled.length;
    else if (event.key === 'ArrowLeft') next = (i - 1 + enabled.length) % enabled.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = enabled.length - 1;
    else return;
    event.preventDefault();
    const target = enabled[next];
    if (!target || target.value === value) return;
    pendingFocus = target.value;
    onChange(target.value);
    requestAnimationFrame(() => rowRef.current?.querySelector<HTMLElement>(`[data-tab="${target.value}"]`)?.focus());
  };

  return (
    <div className={`${styles.wrap} ${className}`.trim()}>
      <div ref={rowRef} className={styles.row} role="tablist" aria-label={ariaLabel} onKeyDown={onKeyDown} onScroll={measure}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="tab"
            data-tab={o.value}
            id={tabId?.(o.value)}
            aria-controls={panelId?.(o.value)}
            aria-selected={o.value === value}
            disabled={o.disabled}
            tabIndex={o.value === value ? 0 : -1}
            className={styles.tab}
            onClick={() => {
              pendingFocus = null;
              onChange(o.value);
            }}
          >
            {o.label}
            {o.count !== undefined && <span className={styles.count}>{o.count}</span>}
          </button>
        ))}
      </div>
      <span className={`${styles.fade} ${styles.fadeLeft} ${edges.left ? styles.show : ''}`} aria-hidden="true" />
      <span className={`${styles.fade} ${styles.fadeRight} ${edges.right ? styles.show : ''}`} aria-hidden="true" />
    </div>
  );
}
