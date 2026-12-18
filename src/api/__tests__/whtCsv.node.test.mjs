import { test } from 'node:test';
import assert from 'node:assert/strict';
import './resolveTs.mjs';

const { whtScheduleCsv, whtCsvFileName } = await import('../../utils/whtCsv.ts');

test('the csv has a header and one row per line with two decimals and CRLF', () => {
  const csv = whtScheduleCsv([
    { usr_id: 1, kra_pin: 'A123456789B', gross_amount: 210.53, wht_amount: 10.53, net_amount: 200 },
    { usr_id: 2, kra_pin: 'P000000001Z', gross_amount: 1050, wht_amount: 50, net_amount: 1000 },
  ]);
  assert.equal(csv, 'KRA PIN,Gross,WHT,Net\r\nA123456789B,210.53,10.53,200.00\r\nP000000001Z,1050.00,50.00,1000.00\r\n');
});

test('an empty schedule is only the header', () => {
  assert.equal(whtScheduleCsv([]), 'KRA PIN,Gross,WHT,Net\r\n');
});

test('values with a comma or quote are quoted', () => {
  const csv = whtScheduleCsv([{ usr_id: 1, kra_pin: 'A,"B', gross_amount: 1, wht_amount: 0, net_amount: 1 }]);
  assert.match(csv, /\r\n"A,""B",1\.00,0\.00,1\.00\r\n$/);
});

test('the file name carries the due date', () => {
  assert.equal(whtCsvFileName('2026-12-25'), 'wht-schedule-2026-12-25.csv');
  assert.equal(whtCsvFileName('2026-12-25T00:00:00Z'), 'wht-schedule-2026-12-25.csv');
  assert.equal(whtCsvFileName(''), 'wht-schedule.csv');
});
