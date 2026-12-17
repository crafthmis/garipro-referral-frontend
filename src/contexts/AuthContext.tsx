'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import * as authService from '@/api/authService';
import { useLoading } from '@/contexts/LoadingContext';
import { getRoleHomePath } from '@/config/siteConfig';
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
    }),
    [user, isLoading, sendOtp, signInWithCode, logout, hasRole],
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
