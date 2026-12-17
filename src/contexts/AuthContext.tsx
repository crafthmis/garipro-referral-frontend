'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import * as authService from '@/api/authService';
import { getMyPermissions } from '@/api/permissionService';
import { useLoading } from '@/contexts/LoadingContext';
import { getRoleHomePath } from '@/config/siteConfig';
import { holdsPermission } from '@/utils/permissions';
import type { AuthFailure } from '@/api/authErrors';
import type { Role, User } from '@/types/auth';

// --- TYPE DEFINITIONS ---
interface AuthContextType {
  user: User | null;
  role: Role | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** Sends a one-time code to the email or phone number. */
  sendOtp: (identifier: string) => Promise<{ ok: true } | { ok: false; failure: AuthFailure }>;
  /** Verifies the code, stores the session and opens the role's home page. Resolves true, or the failure. */
  signInWithCode: (identifier: string, code: string) => Promise<true | AuthFailure>;
  logout: () => Promise<void>;
  /** True when the signed-in user holds one of the roles (no roles given = any signed-in user). */
  hasRole: (roles?: Role[]) => boolean;
  /** The permission words the signed-in user holds; empty until loaded and when signed out. */
  permissions: string[];
  /** True when the user holds the permission (false until the list has loaded). */
  hasPermission: (permission: string) => boolean;
  /** True once the permission list of the signed-in user has loaded, or failed to load (then it stays empty). */
  permissionsReady: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- AUTH PROVIDER COMPONENT ---
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { setAppLoading } = useLoading();

  useEffect(() => {
    setAppLoading(true);
    const session = authService.restoreSession();
    if (session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the stored session needs localStorage, which only exists after mount
      setUser(session.user);
    }
    setIsLoading(false);
    setAppLoading(false);
  }, [setAppLoading]);

  // The list belongs to the user it was loaded for, so a sign-out or another user reads as empty without a reset.
  const userId = user?.id ?? null;
  const [loadedPermissions, setLoadedPermissions] = useState<{ userId: string; list: string[] } | null>(null);
  const permissions = useMemo(
    () => (userId !== null && loadedPermissions?.userId === userId ? loadedPermissions.list : []),
    [userId, loadedPermissions],
  );
  const permissionsReady = userId !== null && loadedPermissions?.userId === userId;

  useEffect(() => {
    if (userId === null) return;
    let cancelled = false;
    getMyPermissions()
      .then((result) => {
        if (!cancelled) setLoadedPermissions({ userId, list: result.permissions });
      })
      .catch((error) => {
        console.error('[AuthContext] Loading the permissions failed:', error);
        if (!cancelled) setLoadedPermissions({ userId, list: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const hasPermission = useCallback((permission: string) => holdsPermission(permissions, permission), [permissions]);

  const sendOtp = useCallback((identifier: string) => authService.sendOtp(identifier), []);

  const signInWithCode = useCallback(
    async (identifier: string, code: string): Promise<true | AuthFailure> => {
      const response = await authService.signInWithCode(identifier, code);
      if ('errorMessage' in response) {
        return response.failure;
      }
      setUser(response.user);
      router.push(getRoleHomePath(response.user.role));
      return true;
    },
    [router],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    router.push('/login');
  }, [router]);

  const hasRole = useCallback(
    (roles?: Role[]): boolean => {
      if (!user) return false;
      if (!roles || roles.length === 0) return true;
      return roles.includes(user.role);
    },
    [user],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: !!user,
      isLoading,
      sendOtp,
      signInWithCode,
      logout,
      hasRole,
      permissions,
      hasPermission,
      permissionsReady,
    }),
    [user, isLoading, sendOtp, signInWithCode, logout, hasRole, permissions, hasPermission, permissionsReady],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// --- HOOK FOR CONSUMING CONTEXT ---
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
