import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteErrorCode, inviteErrorMessage, inviteFieldErrors } from '../inviteErrors.ts';

const apiError = (status, code, message = code, data) => {
  const e = new Error(message);
  e.name = 'ApiError';
  e.status = status;
  e.code = code;
  e.data = data;
  return e;
};

test('code comes from data.code, then the envelope error', () => {
  assert.equal(inviteErrorCode(apiError(404, 'x', 'm', { code: 'invite_invalid' })), 'invite_invalid');
  assert.equal(inviteErrorCode(apiError(409, 'invite_exists')), 'invite_exists');
  assert.equal(inviteErrorCode(new Error('plain')), undefined);
});

test('each named code gets its plain wording', () => {
  const cases = {
    validation_failed: /highlighted/,
    unauthorized: /Sign in/,
    forbidden: /permission/,
    account_disabled: /disabled/,
    not_eligible: /school must be verified/,
    self_invite: /invite yourself/,
    already_owned: /already has/,
    invite_exists: /active invitation/,
    daily_limit: /allowed for today/,
    category_invalid: /licence category/,
    invite_invalid: /not valid/,
    invite_not_found: /not found/,
    invite_not_active: /no longer active/,
    rate_limited: /Too many tries/,
  };
  for (const [code, pattern] of Object.entries(cases)) {
    assert.match(inviteErrorMessage(apiError(409, code), 'x'), pattern, code);
  }
});

test('the backend text is kept and its code prefix dropped', () => {
  const text = inviteErrorMessage(apiError(409, 'invite_exists', 'invite_exists — Already invited on Monday.'), 'x');
  assert.match(text, /Already invited on Monday/);
  assert.doesNotMatch(text, /invite_exists —/);
});

test('validation_failed fields are read and appended', () => {
  const e = apiError(422, 'validation_failed', 'validation_failed', {
    code: 'validation_failed',
    fields: [{ field: 'phone', message: 'Enter a Kenyan mobile number' }, { nope: 1 }],
  });
  assert.deepEqual(inviteFieldErrors(e), [{ field: 'phone', message: 'Enter a Kenyan mobile number' }]);
  assert.match(inviteErrorMessage(e, 'x'), /Enter a Kenyan mobile number/);
});

test('network, offline, server and unknown failures', () => {
  const offline = new Error('x');
  offline.name = 'HttpOfflineError';
  assert.match(inviteErrorMessage(offline, 'f'), /offline/);
  const network = new Error('x');
  network.name = 'HttpNetworkError';
  assert.match(inviteErrorMessage(network, 'f'), /did not give a clear answer/);
  assert.match(inviteErrorMessage(apiError(500, 'boom'), 'f'), /error 500/);
  assert.equal(inviteErrorMessage(apiError(400, 'weird', 'Something odd'), 'f'), 'Something odd');
  assert.equal(inviteErrorMessage('not an error', 'fallback'), 'fallback');
});
