import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

const {
  purchaseErrorCode,
  purchaseErrorMessage,
  purchaseFailureKind,
  purchaseFieldErrors,
  purchaseRetryAfter,
} = await import('../purchaseErrors.ts');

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
  assert.equal(purchaseErrorCode(apiError(409, 'already_purchased', { code: 'already_purchased' })), 'already_purchased');
  assert.equal(purchaseErrorCode(apiError(422, 'category_invalid')), 'category_invalid');
  assert.equal(purchaseErrorCode(new Error('x')), undefined);
});

test('purchase codes are their own failure kind and payment codes pass through', () => {
  assert.equal(purchaseFailureKind(apiError(409, 'already_purchased')), 'already_purchased');
  assert.equal(purchaseFailureKind(apiError(422, 'category_invalid')), 'category_invalid');
  assert.equal(purchaseFailureKind(apiError(409, 'price_missing')), 'price_missing');
  assert.equal(purchaseFailureKind(apiError(402, 'payment_cancelled')), 'cancelled');
  assert.equal(purchaseFailureKind(apiError(402, 'payment_failed')), 'failed');
  assert.equal(purchaseFailureKind(apiError(409, 'payment_in_progress')), 'in_progress');
  assert.equal(purchaseFailureKind(apiError(502, 'gateway_timeout')), 'unconfirmed');
  const offline = new Error('x');
  offline.name = 'HttpOfflineError';
  assert.equal(purchaseFailureKind(offline), 'not_sent');
});

test('field errors are read from validation_failed', () => {
  const e = apiError(422, 'validation_failed', { fields: [{ field: 'phone', message: 'Enter a phone number.' }, { bad: 1 }] });
  assert.deepEqual(purchaseFieldErrors(e), [{ field: 'phone', message: 'Enter a phone number.' }]);
  assert.deepEqual(purchaseFieldErrors(apiError(422, 'validation_failed')), []);
});

test('the wait of a rate limit comes from the body, else the header', () => {
  assert.equal(purchaseRetryAfter(apiError(429, 'rate_limited', { retry_after_seconds: 12 }, 60)), 12);
  assert.equal(purchaseRetryAfter(apiError(429, 'rate_limited', undefined, 30)), 30);
  assert.equal(purchaseRetryAfter(apiError(429, 'rate_limited')), null);
});

test('messages read plainly and carry the wait', () => {
  assert.match(purchaseErrorMessage(apiError(429, 'rate_limited', { retry_after_seconds: 12 }), 'x'), /Try again in 12 seconds\./);
  assert.match(purchaseErrorMessage(apiError(409, 'account_exists'), 'x'), /already exists/);
  assert.match(purchaseErrorMessage(apiError(409, 'already_purchased'), 'x'), /already have this category/);
  const v = apiError(422, 'validation_failed', { fields: [{ field: 'email', message: 'Enter a valid email.' }] });
  assert.match(purchaseErrorMessage(v, 'x'), /Enter a valid email\./);
});

test('payment codes use the payment wording and a non-error uses the fallback', () => {
  assert.match(purchaseErrorMessage(apiError(402, 'payment_cancelled'), 'x'), /Nothing was charged/);
  assert.equal(purchaseErrorMessage('boom', 'fallback'), 'fallback');
});
