import { purchaseErrorCode, purchaseFieldErrors, purchaseRetryAfter } from './purchaseErrors';
import type { FieldError } from '@/types/common';

/** Plain wording for the codes the commission, payout and refund endpoints name. */
const LEAD_IN: Record<string, string> = {
  payout_details_not_found: 'This earner has not saved payout details yet.',
  kra_pin_required: 'A KRA PIN is needed before the details can be verified.',
  mpesa_phone_required: 'An M-Pesa number is needed before the details can be verified.',
  batch_not_found: 'That payout batch was not found.',
  payout_not_found: 'That payout was not found.',
  payout_not_pending: 'That payout is no longer pending, so it cannot be changed.',
  reference_taken: 'That M-Pesa reference is already used on another payout.',
  purchase_not_found: 'That purchase was not found.',
  purchase_not_paid: 'Only a paid purchase can be refunded. It may already be refunded.',
  record_locked: 'That record is already paid and can no longer be changed.',
  period_invalid: 'Choose weekly, fortnightly or monthly.',
  weekday_invalid: 'Choose a day from Monday to Sunday.',
  month_day_invalid: 'Choose a day of the month from 1 to 28.',
  validation_failed: 'Check the highlighted values and try again.',
  forbidden: 'You do not have permission to do that.',
  rate_limited: 'Too many tries from this connection. Wait a moment and try again.',
};

/** The machine name of a failure: data.code, else the envelope error word; undefined when there is none. */
export const commissionErrorCode = (error: unknown): string | undefined => purchaseErrorCode(error);

/** data.fields of a 422 validation_failed, empty when there are none. */
export const commissionFieldErrors = (error: unknown): FieldError[] => purchaseFieldErrors(error);

const _backendText = (error: Error, code: string): string =>
  error.message.startsWith(`${code} — `) ? error.message.slice(code.length + 3) : error.message;

/** The text to show for a failed commission, payout or refund call. */
export const commissionErrorMessage = (error: unknown, fallback = 'Something went wrong. Try again.'): string => {
  if (!(error instanceof Error)) return fallback;
  const code = commissionErrorCode(error);
  if (!code || !LEAD_IN[code]) return error.message && error.name === 'ApiError' ? error.message : fallback;
  const lead = LEAD_IN[code];
  const text = _backendText(error, code);
  let base = !text || text === code ? lead : `${lead} ${text}`;
  const details = commissionFieldErrors(error)
    .map((f) => f.message)
    .filter((m) => m && !base.includes(m));
  if (details.length > 0) base = `${base} ${details.join(' ')}`;
  const wait = code === 'rate_limited' ? purchaseRetryAfter(error) : null;
  if (wait !== null) base = `${base} Try again in ${wait === 1 ? '1 second' : `${wait} seconds`}.`;
  return base;
};
