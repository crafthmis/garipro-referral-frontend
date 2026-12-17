import { apiRequest } from './http';
import { authFailureFrom } from './authErrors';
import {
  clearStoredSession,
  getStoredToken,
  getStoredUserRaw,
  isTokenExpired,
  storeSession,
} from './tokenService';
import type { AuthFailure } from './authErrors';
import type { AuthTokenResponse, BackendUser, SendOtpRequest, User, VerifyOtpRequest } from '@/types/auth';
import { isRole } from '@/types/auth';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const _mapUser = (backend: BackendUser): User | null => {
  if (!isRole(backend.role)) return null;
  return {
    id: String(backend.user_id),
    firstName: backend.first_name,
    lastName: backend.last_name,
    name: [backend.first_name, backend.last_name].filter(Boolean).join(' '),
    email: backend.email,
    phone: backend.phone,
    role: backend.role,
  };
};

const _parseStoredUser = (raw: string): User | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object') return null;
    const candidate = parsed as Partial<User>;
    if (typeof candidate.id !== 'string' || !isRole(candidate.role)) return null;
    return candidate as User;
  } catch {
    return null;
  }
};

// ─── Auth service functions ───────────────────────────────────────────────────

export { isTokenExpired };

/**
 * Asks the server to send a one-time code to the email or phone number.
 * The server answers the same whether or not the account exists. Never throws.
 */
export const sendOtp = async (identifier: string): Promise<{ ok: true } | { ok: false; failure: AuthFailure }> => {
  const body: SendOtpRequest = { identifier: identifier.trim() };
  try {
    await apiRequest<null>('/api/auth/otp/send', { method: 'POST', body: JSON.stringify(body) }, false);
    return { ok: true };
  } catch (error) {
    console.error('[AuthService] Sending the code failed:', error);
    return { ok: false, failure: authFailureFrom(error) };
  }
};

/** Checks the code; on success stores the session (token + user) and returns the user. Never throws. */
export const signInWithCode = async (
  identifier: string,
  code: string,
): Promise<{ user: User } | { errorMessage: string; failure: AuthFailure }> => {
  const body: VerifyOtpRequest = { identifier: identifier.trim(), otp: code.trim() };
  try {
    const data = await apiRequest<AuthTokenResponse>(
      '/api/auth/otp/verify',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
    const user = _mapUser(data.user);
    if (!user) {
      const failure: AuthFailure = { code: 'unknown', message: 'This account has no role in this app.', waitSeconds: null };
      return { errorMessage: failure.message, failure };
    }
    storeSession(data.token, JSON.stringify(user));
    return { user };
  } catch (error) {
    console.error('[AuthService] Code verification failed:', error);
    const failure = authFailureFrom(error);
    return { errorMessage: failure.message, failure };
  }
};

/** Reads the stored session without a network call. Returns null (and clears storage) when it is missing or expired. */
export const restoreSession = (): { user: User } | null => {
  const token = getStoredToken();
  const userRaw = getStoredUserRaw();
  if (!token || !userRaw || isTokenExpired(token)) {
    if (token || userRaw) clearStoredSession();
    return null;
  }
  const user = _parseStoredUser(userRaw);
  if (!user) {
    clearStoredSession();
    return null;
  }
  return { user };
};

/** The bearer token, or null when signed out. */
export const getAuthToken = (): string | null => getStoredToken();

export const logout = async (): Promise<void> => {
  clearStoredSession();
};
