import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearStoredSession,
  decodeJwtPayload,
  getStoredToken,
  getStoredUserRaw,
  isTokenExpired,
  storeSession,
} from '../tokenService.ts';

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const makeToken = (payload) => `${b64url({ alg: 'HS256' })}.${b64url(payload)}.sig`;

beforeEach(() => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => void store.set(k, String(v)),
    removeItem: (k) => void store.delete(k),
  };
});

test('decodes a base64url JWT payload', () => {
  const p = decodeJwtPayload(makeToken({ user_id: 5, role: 'admin', exp: 100 }));
  assert.equal(p.user_id, 5);
  assert.equal(p.role, 'admin');
});

test('expiry: future is live, past, missing exp and garbage are expired', () => {
  const now = 1_000_000_000;
  assert.equal(isTokenExpired(makeToken({ exp: now / 1000 + 60 }), now), false);
  assert.equal(isTokenExpired(makeToken({ exp: now / 1000 - 1 }), now), true);
  assert.equal(isTokenExpired(makeToken({ user_id: 1 }), now), true);
  assert.equal(isTokenExpired('not-a-token', now), true);
});

test('session storage round trip and clear', () => {
  storeSession('tok', '{"id":"1"}');
  assert.equal(getStoredToken(), 'tok');
  assert.equal(getStoredUserRaw(), '{"id":"1"}');
  clearStoredSession();
  assert.equal(getStoredToken(), null);
  assert.equal(getStoredUserRaw(), null);
});
