// Shop sales → open-ketoan ledger intake. Offline tests always run; the ledger tests need a disposable
// open-ketoan (see ../README.md): LEDGER_SERVER and LEDGER_API_KEY. Never point them at a real company.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPlan, stage } from '../../../../src/migration/stage.ts';
import { documentsFrom, loadDecisions, Ledger, cashParity, workbookCash } from '../post-sales.ts';
import type { SaleDocument } from '../post-sales.ts';

const SHOP = fileURLToPath(new URL('../../../../tests/fixtures/shop.xlsx', import.meta.url));
const PLAN = fileURLToPath(new URL('../migration-plan.json', import.meta.url));
const server = process.env.LEDGER_SERVER, key = process.env.LEDGER_API_KEY;
const skip = (!server || !key) && 'set LEDGER_SERVER and LEDGER_API_KEY to a disposable open-ketoan';
const d = { ...loadDecisions(), source: `e2a-shop-t${process.pid}` };
const st = stage(SHOP, loadPlan(PLAN));
const { documents } = documentsFrom(st, d);

test('three invoices become three sale documents; amounts recomputed exactly; no account, no tax rate, no cost', () => {
  assert.deepEqual(documents.map((x) => [x.docNo, x.docDate, x.totals.total, x.lines.length]), [['HD-01', '2026-12-02', 450000, 2], ['HD-02', '2026-12-03', 150000, 1], ['HD-03', '2026-12-03', 120000, 1]]);
  for (const doc of documents) {
    assert.equal(doc.totals.beforeTax + doc.totals.tax, doc.totals.total);
    assert.equal(doc.lines.reduce((s, l) => s + l.amountBeforeTax, 0), doc.totals.beforeTax);
    assert.equal(doc.payments.reduce((s, p) => s + p.amount, 0), doc.totals.total);
  }
  const text = JSON.stringify(documents);
  assert.ok(!/account|accountCode|"debit"|"credit"|cost|taxRate/i.test(text), 'the app tells what happened; the Kernel decides the entries');
  assert.match(documents[0].docKey, /^e2a-shop-t\d+:CN01:sale:HD-01$/);
});

test('a sale line whose product is not accepted never becomes a document line', () => {
  const plan = loadPlan(PLAN);
  plan.tables[0].fields.price.check = { gt: 100000 };
  const r = documentsFrom(stage(SHOP, plan), d);
  assert.deepEqual(r.documents.map((x) => x.docNo), ['HD-01', 'HD-03']);
  assert.equal(r.problems.length, 2);
  assert.ok(r.problems.every((p) => /is not an accepted products\.code/.test(p)));
});

test('the workbook cash per day is what the posted documents add up to (offline)', () => {
  const all = new Set(documents.map((x) => x.docKey));
  assert.deepEqual(cashParity(st, documents, all, workbookCash(SHOP)), [{ day: '2026-12-02', workbook: 450000, ledger: 450000, equal: true }, { day: '2026-12-03', workbook: 270000, ledger: 270000, equal: true }]);
});

test('ledger: dry-run stores nothing; submit → pending; resubmit → unchanged; no duplicate document', { skip }, async () => {
  const ledger = new Ledger(server!, key!);
  assert.ok((await ledger.products(d, st)).ok);
  for (const doc of documents) assert.equal((await ledger.dryRun(doc)).json.data.status, 'pending');
  assert.equal((await ledger.find(documents[0].docKey)).length, 0, 'the dry-run kept nothing');
  for (const doc of documents) assert.equal((await ledger.submit(doc)).json.data.status, 'pending');
  for (const doc of documents) assert.equal((await ledger.submit(doc)).json.meta.idempotency, 'replayed', 'same key: the first answer is replayed');
  for (const doc of documents) assert.equal((await ledger.resend(doc)).json.data.status, 'unchanged', 'same docKey + version: nothing new');
  for (const doc of documents) assert.equal((await ledger.find(doc.docKey)).length, 1);
});

test('ledger: a failed call (wrong key, wrong total) stores nothing; the retry stores it once', { skip }, async () => {
  const doc: SaleDocument = { ...documents[0], docKey: `${d.source}:CN01:sale:RETRY-1`, docNo: 'RETRY-1' };
  const wrongKey = await new Ledger(server!, 'not-a-key-000000').submit(doc);
  assert.equal(wrongKey.status, 401);
  const wrongTotal = await new Ledger(server!, key!).submit({ ...doc, totals: { ...doc.totals, total: doc.totals.total + 1 } });
  assert.equal(wrongTotal.ok, false);
  assert.equal(wrongTotal.json.error.code, 'VALIDATION_ERROR');
  assert.equal((await new Ledger(server!, key!).find(doc.docKey)).length, 0);
  assert.equal((await new Ledger(server!, key!).submit(doc)).json.data.status, 'pending');
  assert.equal((await new Ledger(server!, key!).submit(doc)).json.meta.idempotency, 'replayed');
  assert.equal((await new Ledger(server!, key!).find(doc.docKey)).length, 1);
});

test('ledger: the accountant posts at ACC14; entries balance; cash per day equals the workbook; an older version is refused', { skip }, async () => {
  const ledger = new Ledger(server!, key!);
  const ids = (await Promise.all(documents.map((x) => ledger.find(x.docKey)))).flat().filter((x: any) => x.status === 'pending').map((x: any) => String(x.id));
  const posted = await ledger.postAsAccountant(ids);
  assert.deepEqual(posted.json.data.errors, []);
  for (const doc of documents) {
    const again = await ledger.resend(doc);
    assert.equal(again.json.data.status, 'unchanged');
    const entries: Array<{ debit: number; credit: number }> = again.json.data.entries;
    assert.ok(entries.length > 0);
    assert.equal(entries.reduce((s, e) => s + e.debit, 0), entries.reduce((s, e) => s + e.credit, 0), `${doc.docNo} balances`);
  }
  const postedKeys = new Set((await Promise.all(documents.map((x) => ledger.find(x.docKey)))).flat().filter((x: any) => x.status === 'posted').map((x: any) => x.docKey));
  assert.equal(postedKeys.size, 3);
  assert.ok(cashParity(st, documents, postedKeys, workbookCash(SHOP)).every((c) => c.equal));
  const v2: SaleDocument = { ...documents[2], version: 2 };
  assert.equal((await ledger.submit(v2)).ok, true);
  const old = await ledger.resend(documents[2]); // without a key: with the v1 key the stored v1 answer would be replayed
  assert.equal(old.status, 409, 'a version older than the stored one is a conflict');
});
