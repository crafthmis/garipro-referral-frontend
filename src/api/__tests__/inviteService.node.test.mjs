import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init });
  return new Response(JSON.stringify({ success: true, data: { invites: [], count: 0 } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

const { createInvite, listMyInvites, cancelInvite, listInvites, verifyInvite } = await import('../inviteService.ts');

test('the own list sends only the filters that are set', async () => {
  calls.length = 0;
  await listMyInvites();
  assert.match(calls[0].url, /\/api\/invites\/mine$/);
  await listMyInvites({ status: 'active', limit: 25, offset: 50 });
  assert.match(calls[1].url, /\/api\/invites\/mine\?status=active&limit=25&offset=50$/);
});

test('the admin list sends the instructor filter', async () => {
  calls.length = 0;
  await listInvites({ status: 'used', instructor_id: 7, limit: 25, offset: 0 });
  assert.match(calls[0].url, /\/api\/invites\?status=used&instructor_id=7&limit=25&offset=0$/);
  await listInvites();
  assert.match(calls[1].url, /\/api\/invites$/);
});

test('a create posts the three fields', async () => {
  calls.length = 0;
  const input = { student_name: 'Jane Wanjiru', phone: '0712345678', category_code: 'b1' };
  await createInvite(input);
  assert.match(calls[0].url, /\/api\/invites$/);
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].init.body), input);
});

test('a cancel posts to the invite', async () => {
  calls.length = 0;
  await cancelInvite(42);
  assert.match(calls[0].url, /\/api\/invites\/42\/cancel$/);
  assert.equal(calls[0].init.method, 'POST');
});

test('verify posts the code without a token', async () => {
  calls.length = 0;
  await verifyInvite({ code: 'ABCDEFGHJK' });
  assert.match(calls[0].url, /\/api\/invites\/verify$/);
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].init.body), { code: 'ABCDEFGHJK' });
  const headers = new Headers(calls[0].init.headers);
  assert.equal(headers.get('Authorization'), null);
});

test('create, cancel and verify are not retried after a network failure', async () => {
  const saved = globalThis.fetch;
  for (const send of [
    () => createInvite({ student_name: 'Jane', phone: '0712345678', category_code: 'b1' }),
    () => cancelInvite(1),
    () => verifyInvite({ code: 'x' }),
  ]) {
    let count = 0;
    globalThis.fetch = async () => {
      count += 1;
      throw new Error('down');
    };
    await assert.rejects(send());
    assert.equal(count, 1);
  }
  globalThis.fetch = saved;
});
