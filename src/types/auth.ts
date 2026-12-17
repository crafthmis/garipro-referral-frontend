/** Roles of the referral system, as the backend names them. */
export type Role = 'student' | 'instructor' | 'content_creator' | 'admin';

export const ROLES: readonly Role[] = ['student', 'instructor', 'content_creator', 'admin'];

export const isRole = (value: unknown): value is Role =>
  typeof value === 'string' && (ROLES as readonly string[]).includes(value);

/** The signed-in user as the UI holds it. */
export interface User {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
}

/** User as POST /api/auth/otp/verify returns it. */
export interface BackendUser {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: string;
  enabled: boolean;
  date_created: string;
  last_updated: string;
}

export interface AuthTokenResponse {
  token: string;
  user: BackendUser;
}

/** GET /api/auth/permissions. */
export interface MyPermissions {
  role: string;
  permissions: string[];
}

export interface SendOtpRequest {
  identifier: string;
}

export interface VerifyOtpRequest {
  identifier: string;
  otp: string;
}
