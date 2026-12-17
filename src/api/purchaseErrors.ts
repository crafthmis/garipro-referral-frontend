import type { ApiError } from './http';
import { paymentErrorMessage, paymentFailureKind, type PaymentFailureKind } from './paymentErrors';
import type { FieldError } from '@/types/common';

/** Plain wording for the codes the purchase and sign-up endpoints name; payment codes are worded by paymentErrors.ts. */
const LEAD_IN: Record<string, string> = {
  validation_failed: 'Check the highlighted values and try again.',
  category_invalid: 'That licence category is not available.',
  already_purchased: 'You already have this category, or a payment for it is still waiting.',
  price_missing: 'The price is not set yet. Try again later or contact GariPro support.',
  account_exists: 'An account already exists with that email or phone number. Sign in instead.',
  rate_limited: 'Too many tries from this connection. Wait a moment and try again.',
  forbidden: 'You do not have permission to do that.',
  account_disabled: 'Your account has been disabled. Contact GariPro support.',
};

const _isNamed = (error: unknown, ...names: string[]): boolean =>
  error instanceof Error && names.includes(error.name);

const _asApiError = (error: unknown): ApiError | null => (_isNamed(error, 'ApiError') ? (error as ApiError) : null);

const _dataOf = (error: unknown): Record<string, unknown> | null => {
  const data = _asApiError(error)?.data;
  return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : null;
};

/** The machine name of a failure: data.code, else the envelope error word; undefined when there is none. */
export const purchaseErrorCode = (error: unknown): string | undefined => {
  const api = _asApiError(error);
  if (!api) return undefined;
  const fromData = _dataOf(error)?.code;
  if (typeof fromData === 'string' && fromData) return fromData;
  return api.code;
};

/** data.fields of a 422 validation_failed, empty when there are none. */
export const purchaseFieldErrors = (error: unknown): FieldError[] => {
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

/** The seconds to wait of a 429 rate_limited (data.retry_after_seconds, else the Retry-After header), or null. */
export const purchaseRetryAfter = (error: unknown): number | null => {
  const fromData = _dataOf(error)?.retry_after_seconds;
  const wait = typeof fromData === 'number' ? fromData : _asApiError(error)?.retryAfterSeconds;
  return typeof wait === 'number' && Number.isFinite(wait) && wait > 0 ? Math.ceil(wait) : null;
};

/** What a screen should do about a failed purchase: the payment kinds plus the purchase codes. */
export type PurchaseFailureKind = PaymentFailureKind | 'already_purchased' | 'category_invalid' | 'price_missing';

/** Classifies a failed start. A purchase code wins; everything else is classified as a payment failure. */
export const purchaseFailureKind = (error: unknown): PurchaseFailureKind => {
  const code = purchaseErrorCode(error);
  if (code === 'already_purchased' || code === 'category_invalid' || code === 'price_missing') return code;
  return paymentFailureKind(error);
};

const _backendText = (error: Error, code: string | undefined): string => {
  if (code && error.message.startsWith(`${code} — `)) return error.message.slice(code.length + 3);
  return error.message;
};

/** The text to show for a failed purchase or sign-up call. */
export const purchaseErrorMessage = (error: unknown, fallback: string): string => {
  if (!(error instanceof Error)) return fallback;
  const code = purchaseErrorCode(error);
  if (!code || !LEAD_IN[code]) return paymentErrorMessage(error, fallback);
  const lead = LEAD_IN[code];
  const text = _backendText(error, code);
  let base = !text || text === code ? lead : `${lead} ${text}`;
  const details = purchaseFieldErrors(error)
    .map((f) => f.message)
    .filter((m) => m && !base.includes(m));
  if (details.length > 0) base = `${base} ${details.join(' ')}`;
  const wait = code === 'rate_limited' ? purchaseRetryAfter(error) : null;
  if (wait !== null) base = `${base} Try again in ${wait === 1 ? '1 second' : `${wait} seconds`}.`;
  return base;
};
