import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paymentFailureKind, paymentInProgressPayment, paymentErrorMessage } from '../paymentErrors.ts';

const apiError = (status, code, message = code, data) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  return e;
};
const named = (name) => {
  const e = new Error(name);
  e.name = name;
  return e;
};

test('declines are cancelled or failed, nothing charged', () => {
  assert.equal(paymentFailureKind(apiError(402, 'payment_cancelled')), 'cancelled');
  assert.equal(paymentFailureKind(apiError(402, 'payment_failed')), 'failed');
});

test('no trustworthy result is unconfirmed, never failed', () => {
  assert.equal(paymentFailureKind(apiError(502, 'gateway_timeout')), 'unconfirmed');
  assert.equal(paymentFailureKind(apiError(502, 'payment_unconfirmed')), 'unconfirmed');
  assert.equal(paymentFailureKind(named('HttpNetworkError')), 'unconfirmed');
  assert.equal(paymentFailureKind(named('HttpOfflineError')), 'not_sent');
});

test('payment_in_progress hands back the open payment', () => {
  const open = { payment_id: 7, checkout_request_id: 'ws_CO_1', amount_kes: 100, message: 'Resuming' };
  assert.deepEqual(paymentInProgressPayment(apiError(409, 'payment_in_progress', 'm', open)), open);
  assert.equal(paymentInProgressPayment(apiError(402, 'payment_failed')), null);
  assert.equal(paymentFailureKind(apiError(409, 'payment_in_progress')), 'in_progress');
});

test('messages lead with plain wording', () => {
  assert.match(paymentErrorMessage(apiError(402, 'payment_cancelled', 'Request cancelled by user'), 'x'), /Nothing was charged/);
  assert.match(paymentErrorMessage(named('HttpNetworkError'), 'x'), /cannot tell if you were charged/);
});
