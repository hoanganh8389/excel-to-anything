// Business rules against the workbook's own values (no database).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lineAmount, quotationTotal, validUntil, priceOf, checkDiscount, checkTransition, RuleError } from '../src/domain.ts';

const gold = JSON.parse(readFileSync(new URL('../../../../research/poc/fixtures/quotation.gold.json', import.meta.url), 'utf8')).cells;
const rows = [
  { ref: 'Lines!F2', qty: 2, price: 1500000, disc: 0 },
  { ref: 'Lines!F3', qty: 4, price: 450000, disc: 0.1 },
  { ref: 'Lines!F4', qty: 3, price: 235000, disc: 0.05 },
  { ref: 'Lines!F5', qty: 10, price: 450000, disc: 0.15 },
  { ref: 'Lines!F7', qty: 1, price: 1500000, disc: 0.3 },
];
const rejects = (fn: () => unknown, rule: string) => assert.throws(fn, (e: unknown) => e instanceof RuleError && e.rule === rule);

test('AT-7 (BR-7): every line amount equals the workbook value', () => {
  for (const r of rows) assert.equal(Number(lineAmount(r.qty, r.price, r.disc)), gold[r.ref], r.ref);
});

test('AT-2 (BR-2): the total equals Quote!C10', () => {
  assert.equal(Number(quotationTotal(rows.slice(0, 3).map((r) => lineAmount(r.qty, r.price, r.disc)))), gold['Quote!C10']);
});

test('AT-1 (BR-1): valid until = quote date + 15 days (Quote!B6)', () => {
  const serial = (Date.UTC(2026, 11, 16) - Date.UTC(1899, 11, 30)) / 86400000;
  assert.equal(gold['Quote!B6'], serial);
  assert.equal(validUntil('2026-12-01'), '2026-12-16');
  assert.equal(validUntil('2026-12-20'), '2027-01-04');
});

test('rounding is Excel ROUND (half away from zero) on exact decimals, never float', () => {
  assert.equal(lineAmount(1, '0.5', 0), '1');
  assert.equal(lineAmount('2.5', '0.5', 0), '1');
  assert.equal(lineAmount(3, '0.1', 0), '0');
  assert.equal(lineAmount(7, '333333.33', '0.07'), '2170000');
  assert.equal(quotationTotal(['0.1', '0.2']), '0');
});

test('AT-8 (BR-8): discount between 0 and 0.3', () => {
  checkDiscount('0'); checkDiscount('0.3');
  rejects(() => checkDiscount('0.35'), 'BR-8');
  rejects(() => checkDiscount('-0.01'), 'BR-8');
});

test('AT-6 (BR-6): the price comes from the price list; a missing price is refused (deviation from the workbook, Q2)', () => {
  const prices = new Map([['00123', '1500000'], ['00000', '0']]);
  assert.equal(priceOf('00123', prices), '1500000');
  rejects(() => priceOf('00999', prices), 'BR-6');
  rejects(() => priceOf('00000', prices), 'BR-6');
  assert.equal(gold['Lines!E6'], 0, 'the workbook silently priced 00999 at 0; the app refuses it instead');
});

test('workflow draft -> sent -> won / lost; sending needs a line', () => {
  checkTransition('draft', 'sent', 1);
  checkTransition('sent', 'won', 1);
  checkTransition('sent', 'lost', 1);
  rejects(() => checkTransition('draft', 'sent', 0), 'BR-4');
  rejects(() => checkTransition('draft', 'won', 1), 'WORKFLOW');
  rejects(() => checkTransition('lost', 'sent', 1), 'WORKFLOW');
});
