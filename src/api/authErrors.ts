import type { ApiError } from './http';

/** Codes the OTP endpoints answer with (the `error` word of the envelope). */
export type AuthErrorCode =
  | 'invalid_identifier'
  | 'invalid_otp'
  | 'otp_expired'
  | 'otp_locked'
  | 'otp_rate_limited'
  | 'otp_delivery_failed'
  | 'account_disabled'
  | 'network'
  | 'server'
  | 'unknown';

/** What the login screen needs to show a failed OTP step. */
export interface AuthFailure {
  code: AuthErrorCode;
  message: string;
  /** Seconds to wait before trying again (lock or rate limit), when the server said. */
  waitSeconds: number | null;
}

const KNOWN: readonly AuthErrorCode[] = [
  'invalid_identifier',
  'invalid_otp',
  'otp_expired',
  'otp_locked',
  'otp_rate_limited',
  'otp_delivery_failed',
  'account_disabled',
];

const MESSAGES: Record<string, string> = {
  invalid_identifier: 'Enter a valid email address or phone number.',
  invalid_otp: 'That code is not correct. Check it and try again.',
  otp_expired: 'That code has expired. Ask for a new one.',
  otp_locked: 'Too many wrong codes. Wait a little before trying again.',
  otp_rate_limited: 'Too many codes requested. Wait a little before asking for another.',
  otp_delivery_failed: 'We could not send the code. Try again in a moment.',
  account_disabled: 'Your account has been disabled.',
};

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

/** Turns whatever a failed OTP call threw into a code, a plain message and the wait time. */
export const authFailureFrom = (error: unknown): AuthFailure => {
  if (_isNamed(error, 'HttpOfflineError')) {
    return { code: 'network', message: 'You appear to be offline. Nothing was sent.', waitSeconds: null };
  }
  if (_isNamed(error, 'HttpNetworkError', 'HttpResponseFormatError')) {
    return { code: 'network', message: 'We could not reach the server. Try again in a moment.', waitSeconds: null };
  }
  if (_isNamed(error, 'ApiError')) {
    const api = error as ApiError;
    if (api.status >= 500 && api.code !== 'otp_delivery_failed') {
      return { code: 'server', message: 'The server had a problem. Try again in a moment.', waitSeconds: null };
    }
    const known = KNOWN.find((c) => c === api.code);
    const wait = typeof api.retryAfterSeconds === 'number' ? api.retryAfterSeconds : null;
    if (known) {
      return { code: known, message: MESSAGES[known], waitSeconds: wait };
    }
    return { code: 'unknown', message: api.message || 'Sign in failed.', waitSeconds: wait };
  }
  return { code: 'unknown', message: error instanceof Error && error.message ? error.message : 'Sign in failed.', waitSeconds: null };
};

/** "in 45 seconds" / "in 2 minutes" for a wait. */
export const formatWait = (seconds: number): string => {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
};
