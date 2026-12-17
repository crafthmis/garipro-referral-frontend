'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import localFont from 'next/font/local';
import Button from '@/components/common/Form/Button';
import NavigationLink from '@/components/NavigationLink';
import { menuFor, ROLE_HOME, ROLE_LABEL, toAppRole } from '@/components/SideBar/menuItems';
import siteConfig from '@/config/siteConfig';
import { useAuth } from '@/contexts/AuthContext';
import styles from './SideBar.module.css';

const leckerliOne = localFont({ src: '../../fonts/LeckerliOne-Regular-latin.woff2', weight: '400', style: 'normal', display: 'swap' });

interface SideBarProps {
  isOpen: boolean;
  onClose: () => void;
}

const SideBar: React.FC<SideBarProps> = ({ isOpen, onClose }) => {
  const { user, logout, permissions } = useAuth();
  const pathname = usePathname();
  const role = toAppRole(user?.role);

  if (!role) return null;

  const items = menuFor(role, permissions);
  const home = ROLE_HOME[role];

  // The role's home also matches its sub-pages, so the longest matching entry wins.
  const activeHref = items
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <>
      {isOpen && <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />}
      <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`} aria-label="Main navigation">
        <NavigationLink href={home} className={styles.logo} onClick={onClose}>
          <span className={`${leckerliOne.className} ${styles.logoMark}`}>GP</span>
          <span className={leckerliOne.className}>{siteConfig.name}</span>
        </NavigationLink>
        <p className={styles.roleLabel}>{ROLE_LABEL[role]}</p>
        <nav>
          <ul className={styles.navigationList}>
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === activeHref;
              return (
                <li key={item.href}>
                  <NavigationLink
                    href={item.href}
                    className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon className={styles.navIcon} aria-hidden="true" />
                    {item.label}
                  </NavigationLink>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className={styles.userSection}>
          <p className={styles.userName}>{user?.name}</p>
          <Button variant="ghost" onClick={() => void logout()}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </Button>
        </div>
      </aside>
    </>
  );
};

export default SideBar;
