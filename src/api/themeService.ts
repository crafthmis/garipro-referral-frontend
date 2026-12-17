import siteConfig from '@/config/siteConfig';

export interface Theme {
  theme_id: number;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  error_color: string;
  /** Optional overrides; null/absent means the application default. */
  support_color?: string | null;
  highlight_color?: string | null;
  logo_url?: string;
  logo_filename?: string;
  date_created: string;
  last_updated: string;
}

/**
 * The referral backend has no per-school theme: the brand colours come from siteConfig. This keeps
 * amerxi's Theme shape and getActiveTheme signature so ThemeContext works unchanged.
 */
export const getActiveTheme = async (): Promise<Theme> => ({
  theme_id: 0,
  primary_color: siteConfig.theme.primary,
  secondary_color: siteConfig.theme.secondary,
  accent_color: siteConfig.theme.accent,
  error_color: siteConfig.theme.error,
  support_color: null,
  highlight_color: null,
  date_created: '',
  last_updated: '',
});
