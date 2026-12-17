import type { ApiError } from './http';
import type { InitiatePaymentResult } from '@/types/payment';

/** Plain wording for the M-Pesa payment codes. The backend's own text is kept after the lead-in. */
const LEAD_IN: Record<string, string> = {
  payment_cancelled: 'The prompt was cancelled. Nothing was charged.',
  payment_failed: 'The payment did not go through. Nothing was charged.',
  payment_in_progress: 'An earlier payment is still waiting for M-Pesa. Do not send another.',
  gateway_unavailable: 'The M-Pesa gateway could not be reached.',
  gateway_timeout: 'The M-Pesa gateway did not answer in time.',
  payment_unconfirmed: 'The payment could not be confirmed yet.',
  invalid_amount: 'The amount is not valid: use a whole number of shillings above zero.',
  payment_not_found: 'That payment was not found.',
  payment_not_pending: 'That payment is no longer pending.',
  receipt_taken: 'That M-Pesa receipt is already used by another payment.',
  invalid_receipt: 'The receipt is not valid: use 6 to 20 letters or digits.',
  invalid_action: 'Choose resolve or dismiss.',
  forbidden: 'Only an administrator can do that.',
};

/** What the screen should do about a failed initiate call. */
export type PaymentFailureKind =
  | 'cancelled' // customer cancelled: nothing charged
  | 'failed' // declined or failed: nothing charged
  | 'in_progress' // an earlier prompt is still open; resume it
  | 'unconfirmed' // no trustworthy result: do NOT assume paid or unpaid, check the status
  | 'not_sent' // offline: the request never left the device
  | 'refused' // validation or permission
  | 'unknown';

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

const _asApiError = (error: unknown): ApiError | null => (_isNamed(error, 'ApiError') ? (error as ApiError) : null);

export const paymentErrorCode = (error: unknown): string | undefined => _asApiError(error)?.code;

/** Classifies a failed initiate call. A network failure after sending is `unconfirmed`, never `failed`. */
export const paymentFailureKind = (error: unknown): PaymentFailureKind => {
  if (_isNamed(error, 'HttpOfflineError')) return 'not_sent';
  if (_isNamed(error, 'HttpNetworkError', 'HttpResponseFormatError')) return 'unconfirmed';
  const api = _asApiError(error);
  if (!api) return 'unknown';
  switch (api.code) {
    case 'payment_cancelled':
      return 'cancelled';
    case 'payment_failed':
      return 'failed';
    case 'payment_in_progress':
      return 'in_progress';
    case 'gateway_unavailable':
    case 'gateway_timeout':
    case 'payment_unconfirmed':
      return 'unconfirmed';
    default:
      return api.status >= 500 ? 'unconfirmed' : api.status >= 400 ? 'refused' : 'unknown';
  }
};

/** The payment already awaiting M-Pesa, sent with a 409 payment_in_progress; null for any other failure. */
export const paymentInProgressPayment = (error: unknown): InitiatePaymentResult | null => {
  const api = _asApiError(error);
  if (!api || api.code !== 'payment_in_progress') return null;
  const data = api.data;
  if (data === null || typeof data !== 'object') return null;
  const candidate = data as Partial<InitiatePaymentResult>;
  return typeof candidate.checkout_request_id === 'string' ? (candidate as InitiatePaymentResult) : null;
};

/** The text to show for a failed payment call. */
export const paymentErrorMessage = (error: unknown, fallback: string): string => {
  if (!(error instanceof Error)) return fallback;
  if (_isNamed(error, 'HttpOfflineError')) return 'You appear to be offline. Nothing was sent and nothing was charged.';
  if (_isNamed(error, 'HttpNetworkError', 'HttpResponseFormatError')) {
    return 'The server did not give a clear answer, so we cannot tell if you were charged. Check your payments before trying again.';
  }
  const api = _asApiError(error);
  const code = api?.code;
  if (api && api.status >= 500 && !(code && LEAD_IN[code])) {
    return `The server had a problem (error ${api.status}), so the result is unknown. Check your payments before trying again.`;
  }
  const base = error.message || fallback;
  const lead = code ? LEAD_IN[code] : undefined;
  if (!lead) return base;
  return base.toLowerCase().includes(lead.toLowerCase().slice(0, 20)) ? base : `${lead} ${base}`;
};
