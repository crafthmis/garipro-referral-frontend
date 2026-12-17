import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  referralAttemptsLeft,
  referralErrorCode,
  referralErrorMessage,
  referralFieldErrors,
  referralRetryAfter,
} from '../referralErrors.ts';

const apiError = (status, code, message = code, data) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  return e;
};

test('code comes from data.code, then the envelope error', () => {
  assert.equal(referralErrorCode(apiError(404, 'x', 'm', { code: 'link_invalid' })), 'link_invalid');
  assert.equal(referralErrorCode(apiError(423, 'referral_locked')), 'referral_locked');
  assert.equal(referralErrorCode(new Error('plain')), undefined);
});

test('attempts_left is read from a mismatch and appended to the message', () => {
  const e = apiError(422, 'referral_mismatch', 'referral_mismatch', { code: 'referral_mismatch', attempts_left: 3 });
  assert.equal(referralAttemptsLeft(e), 3);
  assert.match(referralErrorMessage(e, 'x'), /do not match/);
  assert.match(referralErrorMessage(e, 'x'), /3 tries are left/);
  const one = apiError(422, 'referral_mismatch', 'referral_mismatch', { attempts_left: 1 });
  assert.match(referralErrorMessage(one, 'x'), /1 try is left/);
});

test('attempts_left is null when missing or not a number', () => {
  assert.equal(referralAttemptsLeft(apiError(422, 'referral_mismatch')), null);
  assert.equal(referralAttemptsLeft(apiError(422, 'referral_mismatch', 'm', { attempts_left: 'two' })), null);
  assert.equal(referralAttemptsLeft(new Error('plain')), null);
});

test('each named code gets its plain wording', () => {
  const cases = {
    link_invalid: /not valid/,
    referral_locked: /locked/,
    rate_limited: /Too many tries/,
    referral_required: /expired/,
    already_instructor: /already an instructor/,
    referral_limit: /20 open/,
    referral_not_found: /not found/,
    referral_not_open: /no longer open/,
    forbidden: /permission/,
    account_disabled: /disabled/,
  };
  for (const [code, pattern] of Object.entries(cases)) {
    assert.match(referralErrorMessage(apiError(409, code), 'x'), pattern, code);
  }
});

test('the backend text is kept and its code prefix dropped', () => {
  const e = apiError(404, 'link_invalid', 'link_invalid — This link was already used.');
  const text = referralErrorMessage(e, 'x');
  assert.match(text, /already used/);
  assert.doesNotMatch(text, /link_invalid/);
});

test('validation_failed fields are read and appended', () => {
  const e = apiError(422, 'validation_failed', 'validation_failed', {
    code: 'validation_failed',
    fields: [{ field: 'email', message: 'Enter a valid email' }, { nope: 1 }],
  });
  assert.deepEqual(referralFieldErrors(e), [{ field: 'email', message: 'Enter a valid email' }]);
  assert.match(referralErrorMessage(e, 'x'), /Enter a valid email/);
});

test('network, offline, server and unknown failures', () => {
  const offline = new Error('x');
  offline.name = 'HttpOfflineError';
  assert.match(referralErrorMessage(offline, 'f'), /offline/);
  const network = new Error('x');
  network.name = 'HttpNetworkError';
  assert.match(referralErrorMessage(network, 'f'), /did not give a clear answer/);
  assert.match(referralErrorMessage(apiError(500, 'boom'), 'f'), /error 500/);
  assert.equal(referralErrorMessage(apiError(400, 'weird', 'Something odd'), 'f'), 'Something odd');
  assert.equal(referralErrorMessage('not an error', 'fallback'), 'fallback');
});

test('retry_after_seconds is read from a rate_limited answer, else the Retry-After header', () => {
  const body = apiError(429, 'rate_limited', 'rate_limited', { retry_after_seconds: 42 });
  assert.equal(referralRetryAfter(body), 42);
  const header = apiError(429, 'rate_limited');
  header.retryAfterSeconds = 7;
  assert.equal(referralRetryAfter(header), 7);
  assert.equal(referralRetryAfter(apiError(429, 'rate_limited')), null);
  assert.equal(referralRetryAfter(apiError(429, 'rate_limited', 'm', { retry_after_seconds: 0 })), null);
  assert.equal(referralRetryAfter(new Error('plain')), null);
});
