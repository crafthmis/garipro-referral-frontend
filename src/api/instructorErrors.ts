import type { ApiError } from './http';
import type { FieldError } from '@/types/common';

/**
 * Plain wording for the codes the instructor onboarding names. The backend's own text is always kept: a known
 * code only adds a lead-in, and an unknown failure shows the backend message unchanged.
 */
const LEAD_IN: Record<string, string> = {
  validation_failed: 'Check the highlighted values and try again.',
  unauthorized: 'Sign in to continue.',
  forbidden: 'You do not have permission to do that.',
  account_disabled: 'Your account has been disabled. Contact GariPro support.',
  not_found: 'That record was not found.',
  invalid_county: 'Choose a county from the list.',
  licence_taken: 'That licence number cannot be used for a new application.',
  contact_taken: 'That email address or phone number is already registered.',
  application_not_pending: 'That application was already decided or changed. Reload and check.',
  already_suspended: 'That instructor is already suspended.',
  not_suspended: 'That instructor is not suspended.',
  file_too_large: 'A file is larger than 5 MB.',
  unsupported_file_type: 'A file is not of an allowed type. Use JPEG, PNG or PDF (the photo must be JPEG or PNG).',
  storage_unavailable: 'File storage is not available right now. Try again in a moment.',
};

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

const _asApiError = (error: unknown): ApiError | null => (_isNamed(error, 'ApiError') ? (error as ApiError) : null);

const _dataOf = (error: unknown): Record<string, unknown> | null => {
  const data = _asApiError(error)?.data;
  return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
};

/** The machine name of a failure: data.code, else the envelope error word; undefined when there is none. */
export const instructorErrorCode = (error: unknown): string | undefined => {
  const api = _asApiError(error);
  if (!api) return undefined;
  const fromData = _dataOf(error)?.code;
  if (typeof fromData === 'string' && fromData) return fromData;
  return api.code;
};

/** data.fields of a 422 validation_failed, empty when there are none. */
export const instructorFieldErrors = (error: unknown): FieldError[] => {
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

/** The text to show for a failed call: the backend's message, with a plain lead-in for a known code. */
export const instructorErrorMessage = (error: unknown, fallback: string): string => {
  if (!(error instanceof Error)) return fallback;
  if (_isNamed(error, 'HttpOfflineError')) return 'You appear to be offline. Nothing was sent.';
  if (_isNamed(error, 'HttpNetworkError', 'HttpResponseFormatError')) {
    return 'The server did not give a clear answer, so the result is unknown. Reload and check before trying again.';
  }
  const api = _asApiError(error);
  if (api && api.status >= 500 && api.code !== 'storage_unavailable') {
    return `The server had a problem (error ${api.status}). Try again in a moment.`;
  }
  const code = instructorErrorCode(error);
  const lead = code ? LEAD_IN[code] : undefined;
  // A bare code word ("licence_taken") is not a sentence, so the plain wording stands in for it.
  const isBare = !error.message || error.message === code;
  let base = isBare && lead ? lead : error.message || fallback;
  const details = instructorFieldErrors(error)
    .map((f) => f.message)
    .filter((m) => m && !base.includes(m));
  if (details.length > 0) base = `${base} ${details.join(' ')}`;
  if (!lead || base === lead) return base;
  return base.toLowerCase().includes(lead.toLowerCase().slice(0, 20)) ? base : `${lead} ${base}`;
};
