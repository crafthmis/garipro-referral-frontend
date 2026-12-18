import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init });
  return new Response(JSON.stringify({ success: true, data: { commissions: [], count: 0 } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

const { getMyCommissions, getCommissions, refundPurchase } = await import('../commissionService.ts');

test('the own list has no query', async () => {
  calls.length = 0;
  await getMyCommissions();
  assert.match(calls[0].url, /\/api\/commissions\/mine$/);
});

test('the staff list sends only the filters that are set', async () => {
  calls.length = 0;
  await getCommissions({ status: 'payable', user_id: 7, limit: 20, offset: 0 });
  assert.match(calls[0].url, /\/api\/commissions\?status=payable&user_id=7&limit=20&offset=0$/);
  await getCommissions();
  assert.match(calls[1].url, /\/api\/commissions$/);
});

test('a refund posts only the reason to the purchase', async () => {
  calls.length = 0;
  await refundPurchase(42, 'Student asked');
  assert.match(calls[0].url, /\/api\/purchases\/42\/refund$/);
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].init.body), { reason: 'Student asked' });
});

test('a refund is not retried after a network failure', async () => {
  const saved = globalThis.fetch;
  let count = 0;
  globalThis.fetch = async () => {
    count += 1;
    throw new Error('down');
  };
  await assert.rejects(refundPurchase(1, 'x'));
  assert.equal(count, 1);
  globalThis.fetch = saved;
});
