'use client';

import React, { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import NotFound from '@/components/common/NotFound/NotFound';
import { roleForPath, ROLE_HOME, toAppRole } from '@/components/SideBar/menuItems';
import { isPublicPath } from '@/config/siteConfig';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';

interface AuthGuardProps {
  children: ReactNode;
}

/** Sends a signed-out visitor to /login (public pages excepted: /apply is open signed in or out), a signed-in one away from it, and refuses another role's area. */
const AuthGuard = ({ children }: AuthGuardProps) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { setAppLoading } = useLoading();
  const pathname = usePathname();
  const router = useRouter();
  const role = toAppRole(user?.role);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated && !isPublicPath(pathname)) {
      router.replace('/login');
    } else if (isAuthenticated && pathname === '/login') {
      router.replace(role ? ROLE_HOME[role] : '/');
    }
  }, [isLoading, isAuthenticated, pathname, router, role]);

  useEffect(() => {
    setAppLoading(isLoading);
  }, [isLoading, setAppLoading]);

  if (isLoading) return null;

  if (!isAuthenticated) {
    return isPublicPath(pathname) ? <>{children}</> : null;
  }

  const area = roleForPath(pathname);
  if (area && role !== area) {
    return <NotFound title="403 - Access Denied" description="You are not allowed to view this page." />;
  }
  return <>{children}</>;
};

export default AuthGuard;
