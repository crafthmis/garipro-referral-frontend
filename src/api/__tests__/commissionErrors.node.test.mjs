import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

const { commissionErrorCode, commissionFieldErrors, commissionErrorMessage } = await import('../commissionErrors.ts');

const apiError = (status, code, data, retryAfterSeconds, message = code) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  e.retryAfterSeconds = retryAfterSeconds;
  return e;
};

test('the code comes from data.code, else the envelope word', () => {
  assert.equal(commissionErrorCode(apiError(409, 'payout_not_pending', { code: 'payout_not_pending' })), 'payout_not_pending');
  assert.equal(commissionErrorCode(apiError(404, 'batch_not_found')), 'batch_not_found');
  assert.equal(commissionErrorCode(new Error('x')), undefined);
});

test('field errors are read from validation_failed', () => {
  const e = apiError(422, 'validation_failed', { fields: [{ field: 'reference', message: 'Too short.' }, { bad: 1 }] });
  assert.deepEqual(commissionFieldErrors(e), [{ field: 'reference', message: 'Too short.' }]);
  assert.deepEqual(commissionFieldErrors(apiError(422, 'validation_failed')), []);
});

test('each named code has plain wording', () => {
  const cases = {
    payout_details_not_found: /not saved payout details/,
    kra_pin_required: /KRA PIN/,
    mpesa_phone_required: /M-Pesa number/,
    batch_not_found: /batch was not found/,
    payout_not_found: /payout was not found/,
    payout_not_pending: /no longer pending/,
    reference_taken: /already used/,
    purchase_not_found: /purchase was not found/,
    purchase_not_paid: /Only a paid purchase/,
    record_locked: /already paid/,
    forbidden: /permission/,
    period_invalid: /weekly, fortnightly or monthly/,
    weekday_invalid: /Monday to Sunday/,
    month_day_invalid: /1 to 28/,
    validation_failed: /highlighted/,
  };
  for (const [code, re] of Object.entries(cases)) {
    assert.match(commissionErrorMessage(apiError(409, code)), re, code);
  }
});

test('validation text and the rate limit wait are added', () => {
  const v = apiError(422, 'validation_failed', { fields: [{ field: 'reason', message: 'Enter a reason.' }] });
  assert.match(commissionErrorMessage(v), /Enter a reason\./);
  assert.match(commissionErrorMessage(apiError(429, 'rate_limited', { retry_after_seconds: 12 })), /Try again in 12 seconds\./);
});

test('unknown codes and non-errors fall back', () => {
  assert.equal(commissionErrorMessage('boom', 'fallback'), 'fallback');
  assert.equal(commissionErrorMessage(new Error('plain'), 'fallback'), 'fallback');
  assert.match(commissionErrorMessage(apiError(500, 'weird', undefined, undefined, 'weird — detail')), /detail/);
});
