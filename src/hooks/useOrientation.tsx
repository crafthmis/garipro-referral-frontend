'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useWindowSize } from './useWindowSize';

// Define default mobile breakpoint
const DEFAULT_MOBILE_BREAKPOINT = 768;

// Define the context type
interface OrientationContextType {
  isPortrait: boolean;
  isLandscape: boolean;
  isMobile: boolean;
  isLoading: boolean;
  orientationChangeCount: number; // Add a counter to track orientation changes
}

// Create the context with default values
const OrientationContext = createContext<OrientationContextType>({
  isPortrait: false,
  isLandscape: true,
  isMobile: false,
  isLoading: true,
  orientationChangeCount: 0,
});

interface OrientationProviderProps {
  children: React.ReactNode;
  mobileBreakpoint?: number;
}

// Combines two signals rather than picking one: the Screen Orientation API
// reads a device's actual physical rotation (needed so a real phone flip is
// caught instantly, instead of lagging behind mobile browser-chrome resize
// noise the way viewport-dimension methods can), but on desktop -- or
// DevTools' "Responsive" mode with a custom width/height rather than a named
// device preset -- it reports the MONITOR's orientation, not the browser
// window's shape, so a genuinely portrait-shaped window would never trip it
// alone. matchMedia reads the actual viewport shape and closes that gap.
// Either signal saying portrait is enough to show the rotate prompt.
function readIsPortrait(): boolean {
  if (typeof window === 'undefined') return false;

  const screenOrientation = window.screen.orientation;
  const screenSaysPortrait = screenOrientation
    ? screenOrientation.type.startsWith('portrait')
    : false;

  const mediaSaysPortrait = typeof window.matchMedia === 'function'
    ? window.matchMedia('(orientation: portrait)').matches
    : false;

  return screenSaysPortrait || mediaSaysPortrait;
}

// OrientationProvider component
const OrientationProvider: React.FC<OrientationProviderProps> = ({
  children,
  mobileBreakpoint = DEFAULT_MOBILE_BREAKPOINT
}) => {
  // Still used for isMobile only -- a real pixel width, not orientation.
  const { width } = useWindowSize();
  const [isPortrait, setIsPortrait] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [orientationChangeCount, setOrientationChangeCount] = useState(0);

  // Read the real orientation on mount and subscribe to BOTH the Screen
  // Orientation API's change event AND matchMedia's change event whenever
  // each exists -- not either/or -- since readIsPortrait() now needs both
  // signals kept live: a desktop/responsive-mode window resizing into or out
  // of a portrait shape only fires matchMedia's event (the screen itself
  // doesn't rotate), while a real device rotation fires the Screen
  // Orientation API's event.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsPortrait(readIsPortrait());
    setIsLoading(false);

    const handleChange = () => {
      setIsPortrait(readIsPortrait());
      setOrientationChangeCount(prev => prev + 1);
    };

    const cleanups: Array<() => void> = [];

    const screenOrientation = window.screen.orientation;
    if (screenOrientation) {
      screenOrientation.addEventListener('change', handleChange);
      cleanups.push(() => screenOrientation.removeEventListener('change', handleChange));
    }

    if (typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(orientation: portrait)');
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleChange);
        cleanups.push(() => mql.removeEventListener('change', handleChange));
      } else {
        // Legacy MediaQueryList (older Safari) lacks addEventListener.
        mql.addListener(handleChange);
        cleanups.push(() => mql.removeListener(handleChange));
      }
    }

    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  const isMobile = typeof width === 'number' && width <= mobileBreakpoint;

  // Calculate orientation values
  const orientationValues = useMemo(() => ({
    isPortrait,
    isLandscape: !isPortrait,
    isMobile,
    isLoading,
    orientationChangeCount,
  }), [isPortrait, isMobile, isLoading, orientationChangeCount]);

  return (
    <OrientationContext.Provider value={orientationValues}>
      {children}
    </OrientationContext.Provider>
  );
};

// Hook to use the orientation context
const useOrientation = () => {
  const context = useContext(OrientationContext);

  if (context === undefined) {
    throw new Error('useOrientation must be used within an OrientationProvider');
  }

  return context;
};

// Export everything
export { OrientationProvider, useOrientation };
