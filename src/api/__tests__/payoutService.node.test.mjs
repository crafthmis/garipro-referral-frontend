import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
const calls = [];
let reply = { success: true, data: {} };
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init });
  return new Response(JSON.stringify(reply), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

const svc = await import('../payoutService.ts');

test('reads are plain gets with only the set paging', async () => {
  calls.length = 0;
  await svc.listPayoutDetails({ limit: 10, offset: 0 });
  await svc.listPayoutBatches();
  await svc.getPayoutBatch(3);
  await svc.getPayoutWhtSchedule(3);
  await svc.getPayoutsPaused();
  await svc.getPayoutSchedule();
  assert.match(calls[0].url, /\/api\/payout-details\?limit=10&offset=0$/);
  assert.match(calls[1].url, /\/api\/payouts\/batches$/);
  assert.match(calls[2].url, /\/api\/payouts\/batches\/3$/);
  assert.match(calls[3].url, /\/api\/payouts\/batches\/3\/wht-schedule$/);
  assert.match(calls[4].url, /\/api\/payouts\/pause$/);
  assert.match(calls[5].url, /\/api\/payouts\/schedule$/);
  for (const c of calls) assert.notEqual(c.init.method, 'POST');
});

test('the own details may be null', async () => {
  reply = { success: true, data: null };
  assert.equal(await svc.getMyPayoutDetails(), null);
  reply = { success: true, data: {} };
});

test('saving the own details is a put with the two fields', async () => {
  calls.length = 0;
  await svc.saveMyPayoutDetails({ mpesa_phone: '0712345678', kra_pin: 'A123456789B' });
  assert.match(calls[0].url, /\/api\/payout-details\/mine$/);
  assert.equal(calls[0].init.method, 'PUT');
  assert.deepEqual(JSON.parse(calls[0].init.body), { mpesa_phone: '0712345678', kra_pin: 'A123456789B' });
});

test('writes use the right path, method and body', async () => {
  calls.length = 0;
  await svc.verifyPayoutDetails(9);
  await svc.markPayoutPaid(5, 'SLK1234ABC');
  await svc.markPayoutFailed(5, 'Wrong number');
  await svc.setPayoutsPaused(true);
  await svc.setPayoutSchedule({ period: 'monthly', month_day: 15 });
  assert.match(calls[0].url, /\/api\/payout-details\/9\/verify$/);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.body, undefined);
  assert.match(calls[1].url, /\/api\/payouts\/5\/mark-paid$/);
  assert.deepEqual(JSON.parse(calls[1].init.body), { reference: 'SLK1234ABC' });
  assert.match(calls[2].url, /\/api\/payouts\/5\/mark-failed$/);
  assert.deepEqual(JSON.parse(calls[2].init.body), { reason: 'Wrong number' });
  assert.match(calls[3].url, /\/api\/payouts\/pause$/);
  assert.equal(calls[3].init.method, 'PUT');
  assert.deepEqual(JSON.parse(calls[3].init.body), { paused: true });
  assert.match(calls[4].url, /\/api\/payouts\/schedule$/);
  assert.equal(calls[4].init.method, 'PUT');
  assert.deepEqual(JSON.parse(calls[4].init.body), { period: 'monthly', month_day: 15 });
});

test('no write is retried after a network failure', async () => {
  const saved = globalThis.fetch;
  let count = 0;
  globalThis.fetch = async () => {
    count += 1;
    throw new Error('down');
  };
  const writes = [
    () => svc.saveMyPayoutDetails({ mpesa_phone: 'x', kra_pin: 'y' }),
    () => svc.verifyPayoutDetails(1),
    () => svc.markPayoutPaid(1, 'abc'),
    () => svc.markPayoutFailed(1, 'r'),
    () => svc.setPayoutsPaused(false),
    () => svc.setPayoutSchedule({ period: 'weekly', weekday: 5 }),
  ];
  for (const w of writes) {
    count = 0;
    await assert.rejects(w());
    assert.equal(count, 1);
  }
  globalThis.fetch = saved;
});
