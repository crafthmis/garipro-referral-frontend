import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init });
  return new Response(JSON.stringify({ success: true, data: { purchases: [], count: 0 } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

const { getPurchases, getMyPurchases, startPurchase, registerStudent } = await import('../purchaseService.ts');

test('the staff list sends only the filters that are set', async () => {
  calls.length = 0;
  await getPurchases({ status: 'paid', category_code: '', limit: 20, offset: 0 });
  assert.match(calls[0].url, /\/api\/purchases\?status=paid&limit=20&offset=0$/);
  await getPurchases();
  assert.match(calls[1].url, /\/api\/purchases$/);
});

test('the own list has no query', async () => {
  calls.length = 0;
  await getMyPurchases();
  assert.match(calls[0].url, /\/api\/purchases\/mine$/);
});

test('starting a purchase posts only the category and the phone', async () => {
  calls.length = 0;
  await startPurchase({ category_code: 'b1', phone: '0712345678' });
  assert.match(calls[0].url, /\/api\/purchases$/);
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].init.body), { category_code: 'b1', phone: '0712345678' });
});

test('sign-up is a public post without a token', async () => {
  calls.length = 0;
  await registerStudent({ first_name: 'A', last_name: 'B', email: 'a@b.co', phone: '0712345678' });
  assert.match(calls[0].url, /\/api\/students\/register$/);
  assert.equal(calls[0].init.headers.Authorization, undefined);
});
