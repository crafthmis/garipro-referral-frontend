import { clearStoredSession, getStoredToken } from './tokenService';

const DEV_API_URL = 'http://localhost:3610';
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === 'development' ? DEV_API_URL : '');

// Backend response envelope
interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Error carrying the backend's response envelope alongside the message.
 * Extends Error, so callers that only read `.message` are unaffected; callers that need the failure
 * code or payload read `.code` and `.data`. `retryAfterSeconds` comes from a Retry-After header
 * (OTP lock and rate limit answers).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly data?: unknown;
  readonly retryAfterSeconds?: number;

  constructor(message: string, status: number, code?: string, data?: unknown, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** No response was received (connection failed, reset, or the request was aborted). */
export class HttpNetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HttpNetworkError';
  }
}

/** The browser reported it was offline before the request was sent, so it certainly never left the device. */
export class HttpOfflineError extends HttpNetworkError {
  constructor(message = 'You appear to be offline') {
    super(message);
    this.name = 'HttpOfflineError';
  }
}

/** A response arrived but its body was not the backend's JSON envelope (typically a proxy error page). */
export class HttpResponseFormatError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'HttpResponseFormatError';
    this.status = status;
  }
}

/** Per-call behaviour of `apiRequest`. */
export interface ApiRequestConfig {
  /**
   * Try the dev fallback URL after a network error. Defaults to true. Set false for requests that must
   * never be sent twice (a payment): the first attempt may have reached the server.
   */
  allowFallback?: boolean;
}

/** Why a session was ended by the server; shown on the login page (`?reason=`). */
export type SessionEndReason = 'account_disabled' | 'session_expired';

/** A 401 whose error says the session can no longer be used. */
export const sessionEndReason = (error: string | undefined): SessionEndReason | null => {
  if (error === 'account_disabled') return 'account_disabled';
  if (error === 'Invalid or expired token') return 'session_expired';
  return null;
};

let sessionEnding = false;

/** Sign the user out and open the login page with the reason. Runs once per page load, never from the login page. */
const endSession = (reason: SessionEndReason): void => {
  if (typeof window === 'undefined' || sessionEnding) return;
  if (window.location.pathname.startsWith('/login')) return;
  sessionEnding = true;
  clearStoredSession();
  // A full page load on purpose: it drops every in-memory session copy (context, caches).
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?reason=${reason}`);
};

const _normalizeBaseUrl = (value: string): string => value.trim().replace(/\/+$/, '');

const _resolveRequestUrls = (path: string): string[] => {
  if (/^https?:\/\//i.test(path)) {
    return [path];
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const candidates: string[] = [];

  const configured = API_URL ? _normalizeBaseUrl(API_URL) : '';
  if (configured) {
    candidates.push(`${configured}${normalizedPath}`);
  }

  if (process.env.NODE_ENV === 'development') {
    const devFallback = _normalizeBaseUrl(DEV_API_URL);
    if (!configured || configured !== devFallback) {
      candidates.push(`${devFallback}${normalizedPath}`);
    }
  }

  // For backend API calls, avoid same-origin fallback: the Next app answers HTML 404 pages.
  if (!normalizedPath.startsWith('/api/')) {
    candidates.push(normalizedPath);
  }

  return Array.from(new Set(candidates));
};

const _parseRetryAfter = (response: Response): number | undefined => {
  const raw = response.headers.get('Retry-After');
  if (!raw) return undefined;
  const seconds = Number.parseInt(raw, 10);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
};

/**
 * Typed fetch wrapper for the GariPro Referral backend (no tenants: only the bearer token is sent).
 * Throws ApiError with the backend error code and data on non-success responses.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
  config: ApiRequestConfig = {},
): Promise<T> {
  // A FormData body carries its own multipart boundary: the browser sets Content-Type, so none is set here.
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authenticated) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new HttpOfflineError(`You appear to be offline. Request to ${path} was not sent.`);
  }

  const resolvedUrls = _resolveRequestUrls(path);
  const requestUrls = config.allowFallback === false ? resolvedUrls.slice(0, 1) : resolvedUrls;
  let response: Response | null = null;
  let lastNetworkError: unknown = null;

  for (const requestUrl of requestUrls) {
    try {
      response = await fetch(requestUrl, {
        ...options,
        headers,
        // Auth uses the Bearer header; non-credentialed requests avoid CORS rejection.
        credentials: options.credentials ?? 'omit',
      });
      break;
    } catch (error) {
      lastNetworkError = error;
    }
  }

  if (!response) {
    const networkMessage = lastNetworkError instanceof Error ? lastNetworkError.message : 'Unknown network error';
    throw new HttpNetworkError(
      `[Http] Request failed before receiving a response for ${path}. Tried: ${requestUrls.join(', ')}. Last error: ${networkMessage}`,
    );
  }

  const responseText = await response.text();
  let json: ApiEnvelope<T>;

  try {
    json = JSON.parse(responseText) as ApiEnvelope<T>;
  } catch {
    const snippet = responseText.slice(0, 160).trim();
    throw new HttpResponseFormatError(
      `[Http] Expected JSON response from ${path} but received non-JSON content. ` +
        `Status ${response.status}. Body starts with: ${snippet || '<empty>'}`,
      response.status,
    );
  }

  if (!response.ok || !json.success) {
    if (response.status === 401 && authenticated && headers['Authorization']) {
      const reason = sessionEndReason(json.error);
      if (reason) endSession(reason);
    }
    const summary = json.error ?? json.message ?? 'Request failed';
    const detail = json.message && json.message !== summary ? ` — ${json.message}` : '';
    throw new ApiError(`${summary}${detail}`, response.status, json.error, json.data, _parseRetryAfter(response));
  }

  return json.data as T;
}
