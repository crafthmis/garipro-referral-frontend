// Site-wide configuration for GariPro Referral. Values come from NEXT_PUBLIC_* env with defaults.
import type { Role } from '@/types/auth';

const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'GariPro Referral',
  tagline: process.env.NEXT_PUBLIC_SITE_TAGLINE || 'Refer. Teach. Earn.',
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION || 'Refer learners, teach them the road rules and earn with GariPro.',
  domain: process.env.NEXT_PUBLIC_DOMAIN || 'referral.garipro.com',

  company: {
    name: process.env.NEXT_PUBLIC_COMPANY_NAME || 'GariPro',
  },

  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'info@garipro.com',
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || '',
    supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@garipro.com',
  },

  /** Brand colours handed to ThemeContext (the emerald tokens of styles/tokens, as in the main GariPro app). */
  theme: {
    primary: process.env.NEXT_PUBLIC_THEME_PRIMARY || '#065f46',
    secondary: process.env.NEXT_PUBLIC_THEME_SECONDARY || '#10b981',
    accent: process.env.NEXT_PUBLIC_THEME_ACCENT || '#34d399',
    error: process.env.NEXT_PUBLIC_THEME_ERROR || '#ef4444',
  },

  /** The price shown to a student, in whole shillings, VAT included. Display only: the server always charges its own price. */
  studentPriceKes: Number(process.env.NEXT_PUBLIC_STUDENT_PRICE_KES) > 0 ? Number(process.env.NEXT_PUBLIC_STUDENT_PRICE_KES) : 1000,

  /** Where each role lands after signing in. */
  roleHomePaths: {
    student: '/student',
    instructor: '/instructor',
    content_creator: '/content-creator',
    admin: '/admin',
  } satisfies Record<Role, string>,
};

/** Pages anyone can open, signed in or not. */
export const PUBLIC_PATHS: readonly string[] = ['/login', '/apply', '/register'];

export const isPublicPath = (pathname: string): boolean => PUBLIC_PATHS.includes(pathname);

export const getRoleHomePath = (role: Role | undefined): string => (role ? siteConfig.roleHomePaths[role] : '/');

export default siteConfig;
