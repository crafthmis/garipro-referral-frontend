'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Theme, getActiveTheme } from '@/api/themeService';
import { restoreSession } from '@/api/authService';

interface ThemeContextType {
  theme: Theme | null;
  loading: boolean;
  refreshTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshTheme = async () => {
    // Skip fetching if the user has no active session — avoids 401s on public pages.
    if (!restoreSession()) {
      setLoading(false);
      return;
    }
    try {
      const data = await getActiveTheme();
      setTheme(data);
      applyThemeColors(data);
    } catch (error) {
      console.error('[ThemeContext] Failed to load theme:', error);
      // On error, use default colors (already in CSS)
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshTheme();
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, loading, refreshTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

/**
 * Apply theme colors to CSS custom properties
 */
function applyThemeColors(theme: Theme) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  // Only override when the tenant actually has a value; otherwise drop any earlier
  // override so the semantic.css default wins (a tenant with no theme row returns "").
  const set = (cssVar: string, value?: string | null) => {
    if (value) root.style.setProperty(cssVar, value);
    else root.style.removeProperty(cssVar);
  };
  set('--color-primary', theme.primary_color);
  set('--color-secondary', theme.secondary_color);
  set('--color-accent', theme.accent_color);
  set('--color-error', theme.error_color);
  set('--color-support', theme.support_color);
  set('--color-highlight', theme.highlight_color);
}
