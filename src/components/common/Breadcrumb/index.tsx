import React from 'react';
import Link from 'next/link';
import { MapPin, ChevronRight } from 'lucide-react';
import styles from './Breadcrumb.module.css';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  /** Runs when the crumb is clicked and the link's navigation is skipped: for a parent whose list is the page itself (a detail shown in place). */
  onClick?: () => void;
}

interface BreadcrumbProps {
  title: string;
  description?: string;
  items: BreadcrumbItem[];
  className?: string;
  /** Applied to the full variant's inner content box, for callers that need
   *  it to share another container's max-width/centring. */
  contentClassName?: string;
  /** Renders a tight trail-then-title stack with no background/border of its own —
   *  for embedding inside another header row instead of as a full-width banner. */
  compact?: boolean;
  /** Extra content rendered alongside the trail/title/description in the full
   *  variant's own band, e.g. AttemptReviewHeader's score/marks/actions row —
   *  so a caller gets the exact same shared chrome instead of a second band
   *  of its own. Ignored callers render nothing extra, unchanged from today. */
  trailing?: React.ReactNode;
}

function Trail({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const isFirst = index === 0;
        return (
          <li key={index} className={styles.crumb}>
            {isLast ? (
              <span className={styles.current} aria-current="page">{item.label}</span>
            ) : (
              <>
                {item.href ? (
                  <Link
                    href={item.href}
                    className={styles.link}
                    onClick={
                      item.onClick
                        ? (event) => {
                            event.preventDefault();
                            item.onClick?.();
                          }
                        : undefined
                    }
                  >
                    {isFirst && <MapPin size={13} className={styles.homeIcon} />}
                    {item.label}
                  </Link>
                ) : (
                  /* A middle crumb with nowhere to link is still a level in the
                     trail. It used to fall through to the `.current` branch,
                     which both styled it as the current page and swallowed its
                     separator -- so a 3+ level trail silently lost a chevron. */
                  <span className={styles.inactive}>
                    {isFirst && <MapPin size={13} className={styles.homeIcon} />}
                    {item.label}
                  </span>
                )}
                <ChevronRight size={13} className={styles.separator} aria-hidden />
              </>
            )}
          </li>
        );
      })}
    </>
  );
}

export default function Breadcrumb({ title, description, items, className = '', contentClassName = '', compact = false, trailing }: BreadcrumbProps) {
  if (compact) {
    return (
      <div className={`${styles.compactHeader} ${className}`}>
        <nav aria-label="Breadcrumb">
          <ol className={styles.compactTrail}>
            <Trail items={items} />
          </ol>
        </nav>
        <h3 className={styles.compactTitle}>{title}</h3>
      </div>
    );
  }

  return (
    <div className={`${styles.header} ${className}`}>
      <div className={`${styles.wrapper} ${contentClassName}`}>
        <div className={styles.textGroup}>
          <nav aria-label="Breadcrumb">
            <ol className={styles.trail}>
              <Trail items={items} />
            </ol>
          </nav>
          <h3 className={styles.title}>{title}</h3>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {trailing}
      </div>
    </div>
  );
}
