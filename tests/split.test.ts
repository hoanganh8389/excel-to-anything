import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDoc } from 'clone-everything';
import { extract } from '../mod.ts';
import type { Extraction } from '../mod.ts';
import { splitDrafts } from '../src/handoff/split.ts';
import type { RoutingPlan } from '../src/handoff/split.ts';
import { main } from '../cli.ts';
import { validate } from './helpers.ts';

const SHOP = fileURLToPath(new URL('./fixtures/shop.xlsx', import.meta.url));
const PLAN_FILE = fileURLToPath(new URL('../examples/shop/routing-plan.json', import.meta.url));
const plan = (): RoutingPlan => JSON.parse(readFileSync(PLAN_FILE, 'utf8'));
const section = (md: string, title: string) => { const s = md.indexOf(`## ${title}`); if (s < 0) return [] as string[]; const e = md.indexOf('\n## ', s + 3); return md.slice(s, e < 0 ? undefined : e).split('\n').filter((l) => l.startsWith('- ')); };
let x: Extraction;
before(async () => { x = await extract(SHOP); });

test('one workbook, three apps: each owns its tables, routed to the kit the plan names', () => {
  const r = splitDrafts(x, plan());
  assert.deepEqual(r.apps.map((a) => [a.route.name, a.routedKit]), [['Shop Sales', 'opensilk-erp-kit'], ['Shop Inventory', 'opensilk-erp-kit'], ['Shop Accounting', 'opensilk-accounting-kit']]);
  assert.deepEqual(r.findings, []);
  const [sales, inv, acc] = r.apps.map((a) => a.draft.markdown);
  assert.deepEqual(section(sales, 'Records'), ['- Sales: Invoice no, Date, Product code (item), Qty, Price, Amount']);
  assert.deepEqual(section(sales, 'Integrations'), ['- publishes sales.invoice.issued: an invoice is issued (lines, quantities, amounts)']);
  assert.ok(section(inv, 'Business rules').some((l) => l.startsWith('- BR-2: Stock[Out] = SUMIFS(Sales[Qty]')));
  assert.ok(section(inv, 'Integrations').includes('- consumes sales.invoice.issued from Shop Sales: issues the sold quantities from stock'));
  assert.deepEqual(section(acc, 'Records'), ['- Cash: Date, Cash received']);
  assert.ok(!sales.includes('Stock[') && !acc.includes('Purchases['), 'an app only carries its own rules');
  for (const a of r.apps) assert.deepEqual(checkDoc(a.draft.markdown).findings.filter((f) => f.level === 'error').map((f) => f.code), ['CE-PLACEHOLDER']);
});

test('an app reading another app\'s table without consuming its event is refused', () => {
  const p = plan();
  p.apps[1].consumes = [];
  const r = splitDrafts(x, p);
  const f = r.findings.filter((y) => y.code === 'E2A-CROSS-APP-READ');
  assert.equal(f.length, 2, 'Stock[Out] directly, Stock[On hand] through it');
  assert.match(f[0].message, /Stock\[Out\] reads Sales\[[^\]]+\](, Sales\[[^\]]+\])*, owned by Shop Sales/);
});

test('ownership and event wiring are checked: two owners, an unrouted table, a consumed event nobody publishes', () => {
  const p = plan();
  p.apps[2].tables.push('Sales');
  p.apps[1].tables = ['Stock'];
  p.apps[0].publishes = [];
  const r = splitDrafts(x, p);
  const codes = r.findings.map((f) => f.code);
  assert.ok(codes.includes('E2A-ROUTE-OWNER'));
  assert.ok(codes.includes('E2A-ROUTE-UNROUTED'));
  assert.ok(codes.includes('CE-NO-PUBLISHER'), `Clone Everything connect: ${codes.join(', ')}`);
});

test('CLI: draft --routing writes one folder per app that check can gate, plus connect.json', async () => {
  const out = mkdtempSync(join(tmpdir(), 'e2a-split-'));
  const log = console.log; console.log = () => {};
  try { assert.equal(await main(['draft', SHOP, '--out', out, '--routing', PLAN_FILE]), 0); } finally { console.log = log; }
  const run = join(out, readdirSync(out)[0]);
  assert.deepEqual(readdirSync(join(run, 'apps')).sort(), ['connect.json', 'shop-accounting', 'shop-inventory', 'shop-sales']);
  for (const a of ['shop-sales', 'shop-inventory', 'shop-accounting']) {
    for (const f of ['business-doc.md', 'traceability.json', 'excel-evidence.json', 'manifest.json', 'questions.md']) assert.ok(existsSync(join(run, 'apps', a, f)), `${a}/${f}`);
    assert.deepEqual(validate('traceability.schema.json', JSON.parse(readFileSync(join(run, 'apps', a, 'traceability.json'), 'utf8'))), []);
  }
  console.log = () => {};
  try { assert.equal(await main(['check', join(run, 'apps', 'shop-sales')]), 4, 'placeholders keep the gate closed'); } finally { console.log = log; }
  assert.deepEqual(validate('routing-plan.schema.json', plan()), []);
});
