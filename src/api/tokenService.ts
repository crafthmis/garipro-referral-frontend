// Session token and user storage. Pure browser-storage helpers with no imports, so they can run under
// the node test runner. Used by http.ts (bearer header, session end) and authService.ts.

export const AUTH_TOKEN_KEY = 'auth_token';
export const AUTH_USER_KEY = 'auth_user';

interface JwtPayload {
  exp?: number;
  user_id?: number;
  role?: string;
}

const _decodeBase64Url = (segment: string): string => {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
};

/** Reads the claims of a JWT without verifying it (the server verifies); null when it is malformed. */
export const decodeJwtPayload = (token: string): JwtPayload | null => {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const parsed: unknown = JSON.parse(_decodeBase64Url(part));
    return parsed !== null && typeof parsed === 'object' ? (parsed as JwtPayload) : null;
  } catch {
    return null;
  }
};

/** True when the token is malformed, has no expiry, or its expiry has passed. */
export const isTokenExpired = (token: string, nowMs: number = Date.now()): boolean => {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  return nowMs / 1000 > payload.exp;
};

/** The stored bearer token, or null (server-side render, nothing stored). */
export const getStoredToken = (): string | null => {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

export const getStoredUserRaw = (): string | null => {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(AUTH_USER_KEY);
};

export const storeSession = (token: string, userJson: string): void => {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, userJson);
};

export const clearStoredSession = (): void => {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
};
