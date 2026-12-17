import { test } from 'node:test';
import assert from 'node:assert/strict';
import { instructorErrorCode, instructorErrorMessage, instructorFieldErrors } from '../instructorErrors.ts';

const apiError = (status, code, message = code, data) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  return e;
};

test('code comes from data.code, then the envelope error', () => {
  assert.equal(instructorErrorCode(apiError(409, 'x', 'm', { code: 'licence_taken' })), 'licence_taken');
  assert.equal(instructorErrorCode(apiError(409, 'contact_taken')), 'contact_taken');
  assert.equal(instructorErrorCode(new Error('plain')), undefined);
});

test('validation_failed fields are read and appended to the message', () => {
  const e = apiError(422, 'validation_failed', 'validation_failed', {
    code: 'validation_failed',
    fields: [{ field: 'email', message: 'Enter a valid email' }, { nope: 1 }],
  });
  assert.deepEqual(instructorFieldErrors(e), [{ field: 'email', message: 'Enter a valid email' }]);
  assert.match(instructorErrorMessage(e, 'x'), /Enter a valid email/);
});

test('each named code gets its plain wording and keeps the backend text', () => {
  const cases = {
    contact_taken: /already registered/,
    application_not_pending: /already decided/,
    already_suspended: /already suspended/,
    not_suspended: /not suspended/,
    file_too_large: /5 MB/,
    unsupported_file_type: /JPEG, PNG or PDF/,
    storage_unavailable: /storage is not available/,
    forbidden: /permission/,
    account_disabled: /disabled/,
  };
  for (const [code, pattern] of Object.entries(cases)) {
    const bare = instructorErrorMessage(apiError(409, code, code, { code }), 'x');
    assert.match(bare, pattern, code);
  }
  const taken = instructorErrorMessage(apiError(409, 'licence_taken', 'Contact GariPro support.', { code: 'licence_taken' }), 'x');
  assert.match(taken, /Contact GariPro support\./);
});

test('5xx is not shown raw (storage_unavailable aside), non-errors use the fallback', () => {
  assert.match(instructorErrorMessage(apiError(500, 'Failed', 'db down'), 'x'), /server had a problem/);
  assert.equal(instructorErrorMessage('nope', 'fallback'), 'fallback');
  const offline = new Error('off');
  offline.name = 'HttpOfflineError';
  assert.match(instructorErrorMessage(offline, 'x'), /offline/);
});

test('invalid_county is classified and gets its plain wording', () => {
  const e = apiError(422, 'invalid_county', 'invalid_county', { code: 'invalid_county' });
  assert.equal(instructorErrorCode(e), 'invalid_county');
  assert.equal(instructorErrorMessage(e, 'x'), 'Choose a county from the list.');
  const withText = apiError(422, 'invalid_county', 'Choose a county from the list', { code: 'invalid_county' });
  assert.match(instructorErrorMessage(withText, 'x'), /Choose a county from the list/);
});
