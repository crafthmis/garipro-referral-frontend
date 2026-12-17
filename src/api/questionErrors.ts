import type { ApiError } from './http';
import type { FieldError } from '@/types/common';

/**
 * Plain wording for the codes the question, test and attempt APIs name. The backend's own text is always
 * kept: a known code only adds a lead-in, and an unknown failure shows the backend message unchanged.
 */
const LEAD_IN: Record<string, string> = {
  validation_failed: 'Check the highlighted values and try again.',
  invalid_input: 'The data was rejected. Check the values and try again.',
  invalid_id: 'That link is not valid.',
  unauthorized: 'Sign in to continue.',
  forbidden: 'You do not have permission to do that.',
  not_found: 'That item was not found.',
  question_not_found: 'That question was not found.',
  test_not_found: 'That test was not found.',
  attempt_not_found: 'That attempt was not found.',
  not_owner: 'Only the author of this question can do that.',
  stale_write: 'This was saved by someone else after you opened it. It has been reloaded: check it and try again.',
  question_in_use: 'This question is used by tests or has graded answers. Archive it instead.',
  question_archived: 'Archived questions cannot be changed. Restore the question first.',
  question_published: 'A published question cannot be edited. Unpublish it first.',
  question_not_published: 'Only published questions can be added to a test.',
  category_mismatch: 'The question is for a different licence category than the test.',
  invalid_transition: 'That change is not possible from the current status.',
  test_published: 'A published test cannot be changed. Unpublish it first.',
  test_empty: 'Add at least one question before publishing the test.',
  test_has_unpublished_questions: 'Every question in the test must be published and not archived.',
  test_has_answers: 'Students have already answered this question in the test, so it cannot be removed.',
  attempt_finished: 'This attempt is already finished.',
  time_expired: 'The time for this attempt is over.',
  duplicate_answer: 'This question is already answered in this attempt.',
  cannot_finish_empty: 'Answer at least one question before submitting.',
  question_not_in_test: 'That question is not part of this test.',
  no_correct_option: 'Mark at least one option as correct before publishing.',
  lesson_required: 'A lesson quiz needs a lesson.',
  lesson_not_allowed: 'A practice test is not tied to a lesson.',
  invalid_status: 'Unknown status.',
  conflict: 'The record is still used by other data.',
};

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

const _asApiError = (error: unknown): ApiError | null => (_isNamed(error, 'ApiError') ? (error as ApiError) : null);

const _dataOf = (error: unknown): Record<string, unknown> | null => {
  const data = _asApiError(error)?.data;
  return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
};

/** The machine name of a failure: data.code, else the envelope error word; undefined when there is none. */
export const questionErrorCode = (error: unknown): string | undefined => {
  const api = _asApiError(error);
  if (!api) return undefined;
  const fromData = _dataOf(error)?.code;
  if (typeof fromData === 'string' && fromData) return fromData;
  return api.code;
};

/** data.fields of a 400 validation_failed, empty when there are none. */
export const questionFieldErrors = (error: unknown): FieldError[] => {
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

/** The row as it is now, sent with a 409 stale_write (data.current); null for any other failure. */
export const questionStaleCurrent = (error: unknown): unknown => {
  if (questionErrorCode(error) !== 'stale_write') return null;
  return _dataOf(error)?.current ?? null;
};

/** The usage list sent with a 409 question_in_use (data.usage); null otherwise. */
export const questionInUseUsage = (error: unknown): unknown => {
  if (questionErrorCode(error) !== 'question_in_use') return null;
  return _dataOf(error)?.usage ?? null;
};

/** The text to show for a failed call: the backend's message, with a plain lead-in for a known code. */
export const questionErrorMessage = (error: unknown, fallback: string): string => {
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
  const details = questionFieldErrors(error)
    .map((f) => f.message)
    .filter((m) => m && !base.includes(m));
  if (details.length > 0) base = `${base} ${details.join(' ')}`;
  const code = questionErrorCode(error);
  const lead = code ? LEAD_IN[code] : undefined;
  if (!lead) return base;
  return base.toLowerCase().includes(lead.toLowerCase().slice(0, 20)) ? base : `${lead} ${base}`;
};
