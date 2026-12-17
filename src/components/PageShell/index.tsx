import React from 'react';
import styles from './PageShell.module.css';

interface PageShellProps {
  title: string;
  subtitle?: string;
  /** Buttons shown at the right of the heading. */
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** The page frame every screen shares: dashboard background, heading row, centred body. */
const PageShell: React.FC<PageShellProps> = ({ title, subtitle, actions, children }) => (
  <div className={styles.page}>
    <div className={styles.bodyWrap}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      {children}
    </div>
  </div>
);

export default PageShell;
