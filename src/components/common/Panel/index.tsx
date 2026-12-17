import React from 'react';
import styles from './Panel.module.css';

interface PanelProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

/** The raised dashboard panel every screen section sits in. */
const Panel: React.FC<PanelProps> = ({ title, children, className = '' }) => (
  <section className={`${styles.panel} ${className}`}>
    {title && <h2 className={styles.title}>{title}</h2>}
    {children}
  </section>
);

export default Panel;
