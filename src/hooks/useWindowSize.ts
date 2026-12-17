'use client';

import { useState, useEffect, useRef } from 'react';

interface WindowSize {
  width: number | undefined;
  height: number | undefined;
}

// Threshold in pixels to consider a resize significant
const RESIZE_THRESHOLD = 50;
// Debounce time in milliseconds
const DEBOUNCE_TIME = 200;
// Min time between updates in milliseconds
const THROTTLE_TIME = 100;
// Threshold specifically for mobile browser UI changes (address bar hiding/showing)
const MOBILE_UI_THRESHOLD = 100;

export function useWindowSize(): WindowSize {
  // Initialize state with undefined to indicate that window size is not available yet
  const [windowSize, setWindowSize] = useState<WindowSize>({
    width: undefined,
    height: undefined,
  });
  
  // Ref to store previous dimensions and timing info
  const dimensionsRef = useRef({
    width: 0,
    height: 0,
    lastUpdateTime: 0,
    lastScrollTime: 0,
    isScrolling: false,
    debounceTimer: null as NodeJS.Timeout | null,
    scrollTimer: null as NodeJS.Timeout | null,
  });

  useEffect(() => {
    // Only execute on the client
    if (typeof window === 'undefined') return;
    
    // Initialize with current dimensions
    dimensionsRef.current = {
      ...dimensionsRef.current,
      width: window.innerWidth,
      height: window.innerHeight,
    };
    
    // Set initial state
    setWindowSize({
      width: window.innerWidth,
      height: window.innerHeight,
    });

    // Track scrolling to help identify browser UI-induced resizes
    function handleScroll() {
      const now = Date.now();
      dimensionsRef.current.lastScrollTime = now;
      dimensionsRef.current.isScrolling = true;
      
      // Clear any existing scroll timer
      if (dimensionsRef.current.scrollTimer) {
        clearTimeout(dimensionsRef.current.scrollTimer);
      }
      
      // Set a timer to mark when scrolling has stopped
      dimensionsRef.current.scrollTimer = setTimeout(() => {
        dimensionsRef.current.isScrolling = false;
      }, 300);
    }

    // Handler to call on window resize with debouncing and filtering
    function handleResize() {
      const { 
        width: prevWidth, 
        height: prevHeight, 
        lastUpdateTime, 
        lastScrollTime,
        isScrolling, 
        debounceTimer 
      } = dimensionsRef.current;
      
      const now = Date.now();
      
      // Clear any existing debounce timer
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      
      // Throttle updates - skip if last update was too recent
      if (now - lastUpdateTime < THROTTLE_TIME) {
        // Schedule a debounced update
        dimensionsRef.current.debounceTimer = setTimeout(handleResize, DEBOUNCE_TIME);
        return;
      }
      
      const currentWidth = window.innerWidth;
      const currentHeight = window.innerHeight;
      
      // Check if the size change is significant
      const widthChange = Math.abs(currentWidth - prevWidth);
      const heightChange = Math.abs(currentHeight - prevHeight);
      
      // Check if this resize is likely caused by mobile browser UI changes during scrolling
      const isLikelyBrowserUIChange = isScrolling && 
                                     widthChange === 0 && 
                                     heightChange > 0 && 
                                     heightChange < MOBILE_UI_THRESHOLD &&
                                     now - lastScrollTime < 500;
      
      // Ignore height-only changes during scrolling that are likely caused by browser UI
      if (isLikelyBrowserUIChange) {
        return;
      }
      
      // Only proceed if the change is significant or there's a width change
      // Width changes are more important for responsive layouts
      const isSignificantChange = widthChange > RESIZE_THRESHOLD || 
                                 heightChange > RESIZE_THRESHOLD ||
                                 (widthChange > 0 && !isScrolling);  // Any width change is important when not scrolling
      
      if (isSignificantChange) {
        // For height-only changes, use debouncing to wait for scrolling to finish
        if (widthChange === 0 && heightChange > 0) {
          dimensionsRef.current.debounceTimer = setTimeout(() => {
            // Only update if the height is still different after debounce
            // and we're not currently scrolling
            if (Math.abs(window.innerHeight - prevHeight) > RESIZE_THRESHOLD && 
                !dimensionsRef.current.isScrolling) {
              updateSize(window.innerWidth, window.innerHeight);
            }
          }, DEBOUNCE_TIME * 2); // Use longer debounce for height-only changes
        } else {
          // Immediate update for width changes or major height changes when not scrolling
          updateSize(currentWidth, currentHeight);
        }
      }
    }
    
    // Helper to update the size state and refs
    function updateSize(width: number, height: number) {
      setWindowSize({ width, height });
      dimensionsRef.current = {
        ...dimensionsRef.current,
        width,
        height,
        lastUpdateTime: Date.now(),
      };
    }

    // Add event listeners
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // Remove event listeners on cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll);
      
      if (dimensionsRef.current.debounceTimer) {
        clearTimeout(dimensionsRef.current.debounceTimer);
      }
      
      if (dimensionsRef.current.scrollTimer) {
        clearTimeout(dimensionsRef.current.scrollTimer);
      }
    };
  }, []); // Empty array ensures effect runs only on mount and unmount

  return windowSize;
} 