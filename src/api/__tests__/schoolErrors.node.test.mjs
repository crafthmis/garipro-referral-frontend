import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schoolErrorCode, schoolErrorMessage, schoolFieldErrors } from '../schoolErrors.ts';

const apiError = (status, code, message = code, data) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  return e;
};

test('code comes from data.code, then the envelope error', () => {
  assert.equal(schoolErrorCode(apiError(409, 'x', 'm', { code: 'conflict' })), 'conflict');
  assert.equal(schoolErrorCode(apiError(404, 'not_found')), 'not_found');
  assert.equal(schoolErrorCode(new Error('plain')), undefined);
});

test('validation_failed fields are read and appended to the message', () => {
  const e = apiError(422, 'validation_failed', 'validation_failed', {
    code: 'validation_failed',
    fields: [{ field: 'name', message: 'Enter the school name' }, { nope: 1 }],
  });
  assert.deepEqual(schoolFieldErrors(e), [{ field: 'name', message: 'Enter the school name' }]);
  assert.match(schoolErrorMessage(e, 'x'), /Enter the school name/);
});

test('a conflict keeps the backend text, 5xx is not shown raw, non-errors use the fallback', () => {
  const conflict = apiError(409, 'conflict', 'The target school was merged already', { code: 'conflict' });
  assert.match(schoolErrorMessage(conflict, 'x'), /The target school was merged already/);
  assert.match(schoolErrorMessage(apiError(500, 'Failed', 'db down'), 'x'), /server had a problem/);
  assert.equal(schoolErrorMessage('nope', 'fallback'), 'fallback');
});

test('invalid_county is classified and keeps the backend text', () => {
  const e = apiError(422, 'invalid_county', 'Choose a county from the list', { code: 'invalid_county' });
  assert.equal(schoolErrorCode(e), 'invalid_county');
  assert.match(schoolErrorMessage(e, 'x'), /Choose a county from the list/);
});
