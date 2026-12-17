import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authFailureFrom, formatWait } from '../authErrors.ts';

const apiError = (status, code, retryAfterSeconds) => {
  const e = new Error(code);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.retryAfterSeconds = retryAfterSeconds;
  return e;
};

test('known OTP codes keep their code and read plainly', () => {
  assert.equal(authFailureFrom(apiError(401, 'invalid_otp')).code, 'invalid_otp');
  assert.equal(authFailureFrom(apiError(401, 'otp_expired')).code, 'otp_expired');
  assert.equal(authFailureFrom(apiError(502, 'otp_delivery_failed')).code, 'otp_delivery_failed');
});

test('a lock or rate limit carries the wait from Retry-After', () => {
  const f = authFailureFrom(apiError(429, 'otp_locked', 45));
  assert.equal(f.code, 'otp_locked');
  assert.equal(f.waitSeconds, 45);
  assert.equal(authFailureFrom(apiError(429, 'otp_rate_limited')).waitSeconds, null);
});

test('server errors and network errors are not shown raw', () => {
  assert.equal(authFailureFrom(apiError(500, 'Failed to send OTP')).code, 'server');
  const net = new Error('boom');
  net.name = 'HttpNetworkError';
  assert.equal(authFailureFrom(net).code, 'network');
});

test('formatWait', () => {
  assert.equal(formatWait(1), '1 second');
  assert.equal(formatWait(45), '45 seconds');
  assert.equal(formatWait(61), '2 minutes');
});
