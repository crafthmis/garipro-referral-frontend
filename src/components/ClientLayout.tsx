'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import MenuButton from '@/components/common/MenuButton';
import SideBar from '@/components/SideBar';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import styles from './ClientLayout.module.css';

interface ClientLayoutProps {
  children: React.ReactNode;
}

const ClientLayout: React.FC<ClientLayoutProps> = ({ children }) => {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { appIsLoading } = useLoading();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  // The server and the first client render must match, so the signed-in chrome waits for the mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- flips once after mount
    setHasMounted(true);
  }, []);

  const showSplash = hasMounted && appIsLoading;
  // The sign-in and sign-up pages have no side menu.
  const showChrome =
    hasMounted && isAuthenticated && pathname !== '/login' && pathname !== '/apply' && pathname !== '/register';

  return (
    <div className={`${styles.shell} ${showSplash ? styles.shellHidden : ''}`}>
      {showChrome && (
        <div className={styles.menuButtonWrap}>
          <MenuButton onClick={() => setIsSidebarOpen((open) => !open)} isOpen={isSidebarOpen} />
        </div>
      )}
      {showChrome && <SideBar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />}
      <main className={`${styles.main} ${showChrome ? styles.mainWithRail : ''}`}>
        <AuthGuard>{children}</AuthGuard>
      </main>
    </div>
  );
};

export default ClientLayout;
