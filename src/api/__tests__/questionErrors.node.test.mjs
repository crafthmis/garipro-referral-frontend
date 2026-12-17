import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  questionErrorCode,
  questionErrorMessage,
  questionFieldErrors,
  questionStaleCurrent,
} from '../questionErrors.ts';

const apiError = (status, code, message, data) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  return e;
};

test('code comes from data.code, then the envelope error', () => {
  assert.equal(questionErrorCode(apiError(409, 'x', 'm', { code: 'stale_write' })), 'stale_write');
  assert.equal(questionErrorCode(apiError(409, 'attempt_finished', 'm')), 'attempt_finished');
  assert.equal(questionErrorCode(new Error('plain')), undefined);
});

test('validation_failed fields are read and appended to the message', () => {
  const e = apiError(400, 'validation_failed', 'validation_failed', {
    code: 'validation_failed',
    fields: [{ field: 'name', message: 'Give the question a name' }, { nope: 1 }],
  });
  assert.deepEqual(questionFieldErrors(e), [{ field: 'name', message: 'Give the question a name' }]);
  assert.match(questionErrorMessage(e, 'x'), /Give the question a name/);
});

test('stale_write exposes the current row only for that code', () => {
  const current = { qst_id: 3 };
  assert.deepEqual(questionStaleCurrent(apiError(409, 'stale_write', 'm', { code: 'stale_write', current })), current);
  assert.equal(questionStaleCurrent(apiError(409, 'time_expired', 'm', { code: 'time_expired' })), null);
});

test('a known code adds a lead-in and 5xx is not shown raw', () => {
  assert.match(questionErrorMessage(apiError(409, 'test_empty', 'test_empty'), 'x'), /Add at least one question/);
  assert.match(questionErrorMessage(apiError(500, 'Failed', 'Failed — db down'), 'x'), /server had a problem/);
  assert.equal(questionErrorMessage('nope', 'fallback'), 'fallback');
});
