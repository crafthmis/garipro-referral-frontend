import { Banknote, BookOpen, Building2, ClipboardList, CreditCard, FileQuestion, FileText, GraduationCap, Landmark, LayoutDashboard, Mail, Percent, Receipt, ShoppingBag, Wallet, TriangleAlert, UserPlus, Users, type LucideIcon } from 'lucide-react';
import siteConfig from '@/config/siteConfig';
import type { Role } from '@/types/auth';
import { holdsAnyPermission } from '@/utils/permissions';
import { isRole } from '@/types/auth';

export type AppRole = Role;

export interface MenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** The first page of each role, where the root address and a finished sign-in send the user. */
export const ROLE_HOME: Record<AppRole, string> = siteConfig.roleHomePaths;

export const ROLE_LABEL: Record<AppRole, string> = {
  student: 'Student',
  instructor: 'Instructor',
  content_creator: 'Content creator',
  admin: 'Administrator',
};

export const MENU_BY_ROLE: Record<AppRole, MenuItem[]> = {
  student: [
    { label: 'My courses', href: '/student', icon: BookOpen },
    { label: 'Buy a category', href: '/student/courses', icon: ShoppingBag },
    { label: 'Practice tests', href: '/student/tests', icon: ClipboardList },
    { label: 'Payments', href: '/student/payments', icon: CreditCard },
  ],
  instructor: [
    { label: 'Dashboard', href: '/instructor', icon: LayoutDashboard },
    { label: 'Invites', href: '/instructor/invites', icon: Mail },
    { label: 'My school', href: '/instructor/school', icon: Building2 },
  ],
  content_creator: [
    { label: 'Questions', href: '/content-creator', icon: FileQuestion },
    { label: 'Tests', href: '/content-creator/tests', icon: ClipboardList },
  ],
  admin: [
    { label: 'Payments', href: '/admin', icon: CreditCard },
    { label: 'Stuck payments', href: '/admin/stuck-payments', icon: TriangleAlert },
    { label: 'Schools', href: '/admin/schools', icon: Building2 },
    { label: 'Users', href: '/admin/users', icon: Users },
  ],
};

/** The list page of a staff section for a role (/admin/applications, /content-creator/applications); the root when there is no role. */
export function staffListPath(role: AppRole | null, section: 'applications' | 'instructors' | 'schools'): string {
  return role ? `${ROLE_HOME[role]}/${section}` : '/';
}

/** Narrows a role string from the backend to one the app has a menu for. */
export function toAppRole(role: string | undefined | null): AppRole | null {
  const value = (role ?? '').toLowerCase();
  return isRole(value) ? value : null;
}

/** The role whose area a path belongs to (/student/..., /creator/...), or null for a shared path. */
export function roleForPath(pathname: string): AppRole | null {
  const first = pathname.split('/')[1];
  const entry = (Object.entries(ROLE_HOME) as Array<[AppRole, string]>).find(([, home]) => home === `/${first}`);
  return entry ? entry[0] : null;
}

interface PermissionMenuItem {
  label: string;
  icon: LucideIcon;
  /** The item shows when the user holds at least one of these permissions. */
  anyOf: string[];
  /** Where the page lives for each role that has one (the staff pages exist under both prefixes). */
  hrefs: Partial<Record<AppRole, string>>;
}

/** Items shown by permission, in addition to the role's own items. */
export const PERMISSION_MENU: PermissionMenuItem[] = [
  {
    label: 'Applications',
    icon: FileText,
    anyOf: ['applications.read'],
    hrefs: { content_creator: '/content-creator/applications', admin: '/admin/applications' },
  },
  {
    label: 'Instructors',
    icon: GraduationCap,
    anyOf: ['instructors.read'],
    hrefs: { content_creator: '/content-creator/instructors', admin: '/admin/instructors' },
  },
  {
    label: 'Schools',
    icon: Building2,
    anyOf: ['schools.verify', 'schools.edit'],
    hrefs: { content_creator: '/content-creator/schools', admin: '/admin/schools' },
  },
  {
    label: 'Referrals',
    icon: UserPlus,
    anyOf: ['referrals.read_all', 'referrals.read_own'],
    hrefs: { instructor: '/instructor/referrals', content_creator: '/content-creator/referrals', admin: '/admin/referrals' },
  },
  { label: 'Invites', icon: Mail, anyOf: ['invites.read_all'], hrefs: { admin: '/admin/invites' } },
  { label: 'Purchases', icon: Receipt, anyOf: ['purchases.read_all'], hrefs: { admin: '/admin/purchases' } },
  { label: 'Users', icon: Users, anyOf: ['staff_users.create'], hrefs: { admin: '/admin/users' } },
  {
    label: 'Earnings',
    icon: Wallet,
    anyOf: ['commissions.read_own'],
    hrefs: { instructor: '/instructor/earnings', content_creator: '/content-creator/earnings' },
  },
  { label: 'Commissions', icon: Percent, anyOf: ['commissions.read_all'], hrefs: { admin: '/admin/commissions' } },
  { label: 'Payouts', icon: Banknote, anyOf: ['payouts.read_all'], hrefs: { admin: '/admin/payouts' } },
  { label: 'Payout details', icon: Landmark, anyOf: ['payouts.read_all'], hrefs: { admin: '/admin/payout-details' } },
  { label: 'My school', icon: Building2, anyOf: ['instructors.read_own'], hrefs: { instructor: '/instructor/school' } },
];

/** The menu of a role: its own items plus the permission items the user holds, without the same page twice. */
export function menuFor(role: AppRole, permissions: readonly string[]): MenuItem[] {
  const items = [...MENU_BY_ROLE[role]];
  for (const entry of PERMISSION_MENU) {
    const href = entry.hrefs[role];
    if (!href || !holdsAnyPermission(permissions, entry.anyOf)) continue;
    if (items.some((item) => item.href === href)) continue;
    items.push({ label: entry.label, href, icon: entry.icon });
  }
  return items;
}
