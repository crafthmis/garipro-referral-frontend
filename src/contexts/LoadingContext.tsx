'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Upper bound on how long an in-app navigation may keep the app in its loading
// state (layout hidden behind the splash). If nothing has reported the
// navigation as finished by then, the loading state is cleared anyway so the
// app can never be left permanently blank.
const NAVIGATION_TIMEOUT_MS = 8000;

interface LoadingContextType {
  appIsLoading: boolean;
  setAppLoading: (loading: boolean) => void;
  startNavigation: () => void;
  finishNavigation: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
};

interface LoadingProviderProps {
  children: ReactNode;
}

export const LoadingProvider: React.FC<LoadingProviderProps> = ({ children }) => {
  const [appIsLoading, setAppIsLoading] = useState(true);
  const pathname = usePathname();
  // True from startNavigation() until the navigation is known to be over. Only
  // an in-app navigation sets it, so the cold-start splash (which follows the
  // auth-loading logic instead) is never cleared by a route change.
  const isNavigatingRef = useRef(false);
  const navigationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setAppLoading = useCallback((loading: boolean) => {
    setAppIsLoading(loading);
  }, []);

  const finishNavigation = useCallback(() => {
    if (navigationTimerRef.current) {
      clearTimeout(navigationTimerRef.current);
      navigationTimerRef.current = null;
    }
    isNavigatingRef.current = false;
    setAppIsLoading(false);
  }, []);

  const startNavigation = useCallback(() => {
    isNavigatingRef.current = true;
    if (navigationTimerRef.current) {
      clearTimeout(navigationTimerRef.current);
    }
    navigationTimerRef.current = setTimeout(finishNavigation, NAVIGATION_TIMEOUT_MS);
    setAppIsLoading(true);
  }, [finishNavigation]);

  // The provider sits above every page and layout, so unlike the per-link
  // effects it can't be unmounted by the navigation itself. (Navigating to a
  // "game page" removes the sidebar -- and with it the clicked link -- so that
  // link's own "finished" effect never gets to run.) A path change after
  // startNavigation() means the new route has committed.
  useEffect(() => {
    if (isNavigatingRef.current) {
      finishNavigation();
    }
  }, [pathname, finishNavigation]);

  useEffect(() => {
    return () => {
      if (navigationTimerRef.current) {
        clearTimeout(navigationTimerRef.current);
      }
    };
  }, []);

  const value = {
    appIsLoading,
    setAppLoading,
    startNavigation,
    finishNavigation,
  };

  return (
    <LoadingContext.Provider value={value}>
      {children}
    </LoadingContext.Provider>
  );
}; 