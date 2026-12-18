import type { ApiError } from './http';
import type { FieldError } from '@/types/common';

/**
 * Plain wording for the codes the invite endpoints name. The backend's own text is kept after a lead-in;
 * an unknown failure shows the backend message unchanged. The wording never says which part of a check failed.
 */
const LEAD_IN: Record<string, string> = {
  validation_failed: 'Check the highlighted values and try again.',
  unauthorized: 'Sign in to continue.',
  forbidden: 'You do not have permission to do that.',
  account_disabled: 'Your account has been disabled. Contact GariPro support.',
  not_eligible: 'Your school must be verified by GariPro before you can invite students.',
  self_invite: 'You cannot invite yourself. Use another phone number.',
  already_owned: 'That student already has or is buying this category.',
  invite_exists: 'That student already has an active invitation for this category.',
  daily_limit: 'You have reached the number of invitations allowed for today. Try again tomorrow.',
  category_invalid: 'Choose a licence category from the list.',
  invite_invalid: 'This invitation link is not valid. It may have expired, been used or been cancelled.',
  invite_not_found: 'That invitation was not found.',
  invite_not_active: 'That invitation is no longer active, so it cannot be cancelled.',
  rate_limited: 'Too many tries from this connection. Wait a moment and try again.',
};

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

const _asApiError = (error: unknown): ApiError | null => (_isNamed(error, 'ApiError') ? (error as ApiError) : null);

const _dataOf = (error: unknown): Record<string, unknown> | null => {
  const data = _asApiError(error)?.data;
  return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
};

/** The machine name of a failure: data.code, else the envelope error word; undefined when there is none. */
export const inviteErrorCode = (error: unknown): string | undefined => {
  const api = _asApiError(error);
  if (!api) return undefined;
  const fromData = _dataOf(error)?.code;
  if (typeof fromData === 'string' && fromData) return fromData;
  return api.code;
};

/** data.fields of a 422 validation_failed, empty when there are none. */
export const inviteFieldErrors = (error: unknown): FieldError[] => {
  const fields = _dataOf(error)?.fields;
  if (!Array.isArray(fields)) return [];
  const out: FieldError[] = [];
  for (const f of fields) {
    if (f && typeof f === 'object') {
      const { field, message } = f as { field?: unknown; message?: unknown };
      if (typeof field === 'string' && typeof message === 'string') out.push({ field, message });
    }
  }
  return out;
};

/** The message without the "code — " prefix the API client puts in front of the backend's text. */
const _backendText = (error: Error, code: string | undefined): string => {
  if (code && error.message.startsWith(`${code} — `)) return error.message.slice(code.length + 3);
  return error.message;
};

/** The text to show for a failed call: a plain lead-in for a known code plus the backend's text, */
export const inviteErrorMessage = (error: unknown, fallback: string): string => {
  if (!(error instanceof Error)) return fallback;
  if (_isNamed(error, 'HttpOfflineError')) return 'You appear to be offline. Nothing was sent.';
  if (_isNamed(error, 'HttpNetworkError', 'HttpResponseFormatError')) {
    return 'The server did not give a clear answer, so the result is unknown. Reload and check before trying again.';
  }
  const api = _asApiError(error);
  if (api && api.status >= 500) {
    return `The server had a problem (error ${api.status}). Try again in a moment.`;
  }
  const code = inviteErrorCode(error);
  const lead = code ? LEAD_IN[code] : undefined;
  const text = _backendText(error, code);
  const isBare = !text || text === code;
  let base = isBare && lead ? lead : text || fallback;
  const details = inviteFieldErrors(error)
    .map((f) => f.message)
    .filter((m) => m && !base.includes(m));
  if (details.length > 0) base = `${base} ${details.join(' ')}`;
  if (lead && base !== lead && !base.toLowerCase().includes(lead.toLowerCase().slice(0, 20))) base = `${lead} ${base}`;
  return base;
};
