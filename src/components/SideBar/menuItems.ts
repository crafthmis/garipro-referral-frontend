import { BookOpen, ClipboardList, CreditCard, FileQuestion, LayoutDashboard, Mail, TriangleAlert, Users, type LucideIcon } from 'lucide-react';
import siteConfig from '@/config/siteConfig';
import type { Role } from '@/types/auth';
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
    { label: 'Practice tests', href: '/student/tests', icon: ClipboardList },
    { label: 'Payments', href: '/student/payments', icon: CreditCard },
  ],
  instructor: [
    { label: 'Dashboard', href: '/instructor', icon: LayoutDashboard },
    { label: 'Invites', href: '/instructor/invites', icon: Mail },
  ],
  content_creator: [
    { label: 'Questions', href: '/content-creator', icon: FileQuestion },
    { label: 'Tests', href: '/content-creator/tests', icon: ClipboardList },
  ],
  admin: [
    { label: 'Payments', href: '/admin', icon: CreditCard },
    { label: 'Stuck payments', href: '/admin/stuck-payments', icon: TriangleAlert },
    { label: 'Users', href: '/admin/users', icon: Users },
  ],
};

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
