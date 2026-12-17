import type { ApiError } from './http';
import type { FieldError } from '@/types/common';

/**
 * Plain wording for the codes the school registry names. The backend's own text is always kept: a known
 * code only adds a lead-in, and an unknown failure shows the backend message unchanged.
 */
const LEAD_IN: Record<string, string> = {
  validation_failed: 'Check the highlighted values and try again.',
  unauthorized: 'Sign in to continue.',
  forbidden: 'You do not have permission to do that.',
  not_found: 'That school was not found.',
  conflict: 'That change conflicts with the current state of the registry.',
  invalid_county: 'Choose a county from the list.',
  school_exists: 'A school with that name already exists in that county.',
  school_merged: 'That school was merged into another one and cannot be changed.',
  target_merged: 'The school you chose to keep was merged already. Pick the school it was merged into.',
  same_school: 'Pick a different school to keep.',
  school_not_found: 'That school was not found.',
};

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

const _asApiError = (error: unknown): ApiError | null => (_isNamed(error, 'ApiError') ? (error as ApiError) : null);

const _dataOf = (error: unknown): Record<string, unknown> | null => {
  const data = _asApiError(error)?.data;
  return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
};

/** The machine name of a failure: data.code, else the envelope error word; undefined when there is none. */
export const schoolErrorCode = (error: unknown): string | undefined => {
  const api = _asApiError(error);
  if (!api) return undefined;
  const fromData = _dataOf(error)?.code;
  if (typeof fromData === 'string' && fromData) return fromData;
  return api.code;
};

/** data.fields of a 422 validation_failed, empty when there are none. */
export const schoolFieldErrors = (error: unknown): FieldError[] => {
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
export const schoolErrorMessage = (error: unknown, fallback: string): string => {
  if (!(error instanceof Error)) return fallback;
  if (_isNamed(error, 'HttpOfflineError')) return 'You appear to be offline. Nothing was sent.';
  if (_isNamed(error, 'HttpNetworkError', 'HttpResponseFormatError')) {
    return 'The server did not give a clear answer, so the result is unknown. Reload and check before trying again.';
  }
  const api = _asApiError(error);
  if (api && api.status >= 500) {
    return `The server had a problem (error ${api.status}). Try again in a moment.`;
  }
  let base = error.message || fallback;
  const details = schoolFieldErrors(error)
    .map((f) => f.message)
    .filter((m) => m && !base.includes(m));
  if (details.length > 0) base = `${base} ${details.join(' ')}`;
  const code = schoolErrorCode(error);
  const lead = code ? LEAD_IN[code] : undefined;
  if (!lead) return base;
  return base.toLowerCase().includes(lead.toLowerCase().slice(0, 20)) ? base : `${lead} ${base}`;
};
