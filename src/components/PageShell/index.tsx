'use client';

import React from 'react';
import Breadcrumb, { type BreadcrumbItem } from '@/components/common/Breadcrumb';
import { ROLE_HOME } from '@/components/SideBar/menuItems';
import { useAuth } from '@/contexts/AuthContext';
import styles from './PageShell.module.css';

interface PageShellProps {
  title: string;
  subtitle?: string;
  /** Buttons shown at the right of the heading. */
  actions?: React.ReactNode;
  /** Pages between Home and this one, for example the list a detail page belongs to. */
  trail?: BreadcrumbItem[];
  children: React.ReactNode;
}

/** The page frame every screen shares: dashboard background, breadcrumb header (Home, parents, this page), centred body. */
const PageShell: React.FC<PageShellProps> = ({ title, subtitle, actions, trail = [], children }) => {
  const { role } = useAuth();
  const items: BreadcrumbItem[] = [{ label: 'Home', href: role ? ROLE_HOME[role] : '/' }, ...trail, { label: title }];

  return (
    <div className={styles.page}>
      <Breadcrumb
        title={title}
        description={subtitle}
        items={items}
        contentClassName={styles.crumbContent}
        trailing={actions ? <div className={styles.actions}>{actions}</div> : undefined}
      />
      <div className={styles.bodyWrap}>{children}</div>
    </div>
  );
};

export default PageShell;
