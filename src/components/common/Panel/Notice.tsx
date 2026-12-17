import React from 'react';
import styles from './Notice.module.css';

interface NoticeProps {
  tone: 'success' | 'warning' | 'error';
  children: React.ReactNode;
}

/** A short status message inside a panel. */
const Notice: React.FC<NoticeProps> = ({ tone, children }) => (
  <p className={`${styles.notice} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
    {children}
  </p>
);

export default Notice;
