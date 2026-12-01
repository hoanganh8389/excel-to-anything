// migrate and verify against an in-memory app (node:http) that behaves like the quotation example:
// idempotent writes, computed values on read, and an option to get one amount wrong.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlan, stage } from '../src/migration/stage.ts';
import type { MigrationPlan } from '../src/migration/stage.ts';
import { apply } from '../src/migration/apply.ts';
import { verify } from '../src/verification/parity.ts';
import { main } from '../cli.ts';
import { validate } from './helpers.ts';
import { ownerAnswers } from '../examples/quotation/app/spec/make-spec.ts';
import { lineAmount, quotationTotal, validUntil } from '../examples/quotation/app/src/domain.ts';

const WB = fileURLToPath(new URL('../research/poc/fixtures/quotation.xlsx', import.meta.url));
const OTHER = fileURLToPath(new URL('../research/poc/fixtures/inventory.xlsx', import.meta.url));
const PLAN_FILE = fileURLToPath(new URL('../examples/quotation/app/migration-plan.json', import.meta.url));
const quiet = async <T>(fn: () => Promise<T>) => { const l = console.log, e = console.error; console.log = () => {}; console.error = () => {}; try { return await fn(); } finally { console.log = l; console.error = e; } };

// ---------- the in-memory app ----------
function fakeApp(opts: { wrongAmountOnLine?: number } = {}) {
  const replies = new Map<string, unknown>();
  const prices = new Map<string, { name: string; price: string }>();
  const quotes: Array<{ id: string; number: string; quoteDate: string; lines: any[] }> = [];
  const calls: string[] = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', () => {
      const send = (x: unknown, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
      const key = req.headers['idempotency-key'] as string | undefined;
      if (req.method === 'POST') calls.push(`${req.url} ${key}`);
      if (key && replies.has(key)) return send({ ...(replies.get(key) as object), meta: { idempotency: 'replayed' } });
      const done = (x: unknown) => { if (key) replies.set(key, x); send(x); };
      const input = body ? JSON.parse(body) : {};
      const view = (q: (typeof quotes)[number]) => ({ id: q.id, number: q.number, validUntil: validUntil(q.quoteDate), total: quotationTotal(q.lines.map((l) => l.amount)) + '.00', lines: q.lines });
      let m: RegExpExecArray | null;
      if (req.method === 'POST' && req.url === '/api/v1/quotation/price-items') { for (const it of input.items) prices.set(it.itemCode, { name: it.name, price: it.unitPrice }); return done({ ok: true, data: { created: input.items.length } }); }
      if (req.method === 'POST' && req.url === '/api/v1/quotation/quotations') { const q = { id: String(quotes.length + 1), number: input.number, quoteDate: input.quoteDate, lines: [] }; quotes.push(q); return done({ ok: true, data: view(q) }); }
      if (req.method === 'POST' && (m = /^\/api\/v1\/quotation\/quotations\/(\d+)\/lines$/.exec(req.url!))) {
        const q = quotes.find((x) => x.id === m![1])!; const p = prices.get(input.itemCode);
        if (!p) return send({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'BR-6' } }, 400);
        let amount = lineAmount(input.qty, p.price, input.discount);
        if (opts.wrongAmountOnLine === q.lines.length + 1) amount = String(Number(amount) + 1);
        q.lines.push({ itemName: p.name, unitPrice: `${p.price}.00`, amount: `${amount}.00`, sourceRef: input.sourceRef });
        return done({ ok: true, data: view(q) });
      }
      if (req.method === 'GET' && (m = /^\/api\/v1\/quotation\/quotations\/(\d+)$/.exec(req.url!))) return send({ ok: true, data: view(quotes.find((x) => x.id === m![1])!) });
      send({ ok: false, error: { code: 'NOT_FOUND', message: req.url } }, 404);
    });
  });
  return { server, calls, quotes, start: () => new Promise<string>((r) => server.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${(server.address() as any).port}`))) };
}

let run = '';
before(async () => {
  const out = mkdtempSync(join(tmpdir(), 'e2a-p5-'));
  assert.equal(await quiet(() => main(['draft', WB, '--out', out])), 0);
  run = join(out, readdirSync(out)[0]);
  ownerAnswers(run);
  assert.equal(await quiet(() => main(['spec', run, '--source', WB])), 0);
});
after(() => rmSync(run, { recursive: true, force: true }));

test('stage: every row accepted or rejected with a reason; counts and sums reconcile', () => {
  const st = stage(WB, loadPlan(PLAN_FILE));
  assert.equal(st.balanced, true);
  assert.deepEqual(st.tables.map((t) => [t.name, t.sourceRows, t.accepted, t.rejected]), [['priceItems', 3, 3, 0], ['quotations', 1, 1, 0], ['lines', 6, 3, 3]]);
  assert.deepEqual(st.tables[0].sums.unitPrice, { source: '2185000', accepted: '2185000', rejected: '0' });
  assert.deepEqual(st.tables[2].sums.qty, { source: '21', accepted: '9', rejected: '12' });
  assert.equal(st.tables[2].sums.discount, undefined, 'sum: false');
  assert.ok(st.tables[2].rows.filter((r) => r.status === 'rejected').every((r) => /Q-0002 is not an accepted quotations\.number/.test(r.reason!)));
  assert.deepEqual(st.tables[0].rows.map((r) => r.values.itemCode), ['00123', '00456', '00789'], 'codes keep their leading zeros');
  assert.equal(st.tables[1].rows[0].values.quoteDate, '2026-12-01', 'Excel date → ISO');
  assert.deepEqual(validate('reconciliation.schema.json', st), []);
  assert.deepEqual(validate('migration-plan.schema.json', loadPlan(PLAN_FILE)), []);
});

test('stage: a check rejects the row and names the rule; plan mistakes are refused', () => {
  const plan: MigrationPlan = JSON.parse(readFileSync(PLAN_FILE, 'utf8'));
  plan.tables[2].fields.discount.check = { gte: 0, lte: 0.05, rule: 'BR-8' };
  const st = stage(WB, plan);
  const r = st.tables[2].rows.find((x) => x.ref === 'Lines!3')!;
  assert.deepEqual([r.status, r.rule], ['rejected', 'BR-8']);
  assert.match(r.reason!, /discount must be at most 0\.05/);
  const bad = (mutate: (p: any) => void) => { const p = JSON.parse(readFileSync(PLAN_FILE, 'utf8')); mutate(p); const f = join(run, 'bad-plan.json'); writeFileSync(f, JSON.stringify(p)); return () => loadPlan(f); };
  assert.throws(bad((p) => { p.tables[2].fields.quoteNo.ref = 'nowhere.number'; }), /must point to a table listed before it/);
  assert.throws(bad((p) => { p.tables[0].form = { sheet: 'Items' }; }), /exactly one of rows \/ form/);
  assert.throws(() => stage(WB, { ...plan, tables: [{ ...plan.tables[0], fields: { x: { column: 'Nope' } } }] }), /column "Nope"/);
});

test('apply: one key per row, parents before children, a rerun replays every call', async () => {
  const app = fakeApp(); const api = await app.start();
  try {
    const plan = loadPlan(PLAN_FILE), st = stage(WB, plan);
    const first = await apply(plan, st, api, { manager: 'm', sales: 's' });
    assert.deepEqual([first.sent, first.replayed, first.failed], [7, 0, 0], "3 price items in one batch call + 1 quotation + 3 lines");
    assert.equal(app.calls.length, 5);
    assert.equal(app.quotes[0].lines.length, 3);
    assert.match(app.calls[2], / xlsx-86e606645ba2-Lines-2$/);
    assert.equal(app.quotes[0].lines[0].sourceRef, '86e606645ba2:Lines!2');
    const again = await apply(plan, st, api, { manager: 'm', sales: 's' });
    assert.deepEqual([again.sent, again.replayed], [7, 7]);
    assert.equal(app.quotes.length, 1);
    assert.equal(app.quotes[0].lines.length, 3, 'no duplicates');
  } finally { app.server.close(); }
});

test('verify: VERIFIED when every output matches; the denominator counts excluded rows', async () => {
  const app = fakeApp(); const api = await app.start();
  try {
    assert.equal(await quiet(() => main(['migrate', run, '--plan', PLAN_FILE, '--source', WB, '--apply', '--api', api, '--token', 'manager=m', '--token', 'sales=s'])), 0);
    assert.equal(await quiet(() => main(['verify', run, '--plan', PLAN_FILE, '--source', WB, '--api', api, '--token', 'manager=m'])), 0);
    const r = JSON.parse(readFileSync(join(run, 'parity-report.json'), 'utf8'));
    assert.equal(r.status, 'VERIFIED');
    assert.deepEqual(r.summary, { inScope: 20, checked: 11, passed: 11, failed: 0, deviations: 0, excluded: 9, unchecked: 0 });
    assert.equal(r.summary.inScope, r.summary.passed + r.summary.failed + r.summary.deviations + r.summary.excluded + r.summary.unchecked);
    assert.deepEqual(r.targets.map((t: any) => [t.target, t.critical]), [['Quote[Valid until]', false], ['Quote!C10', true], ['Lines[Item name]', false], ['Lines[Unit price]', true], ['Lines[Amount]', true]]);
    assert.deepEqual(validate('parity-report.schema.json', r), []);
  } finally { app.server.close(); }
});

test('verify: one wrong amount BLOCKS; a missing money check BLOCKS; a missing text check is PARTIAL', async () => {
  const plan = loadPlan(PLAN_FILE);
  const bad = fakeApp({ wrongAmountOnLine: 2 }); const api = await bad.start();
  try {
    const st = stage(WB, plan);
    writeFileSync(join(run, 'migration/reconciliation.json'), JSON.stringify(st));
    writeFileSync(join(run, 'migration/apply-log.json'), JSON.stringify(await apply(plan, st, api, { manager: 'm', sales: 's' })));
    const r = await verify(run, { source: WB, plan, api, tokens: { manager: 'm' } });
    assert.equal(r.status, 'BLOCKED');
    const amount = r.targets.find((t) => t.target === 'Lines[Amount]')!;
    assert.deepEqual(amount.failures, [{ cell: 'Lines!F3', expected: 1620000, observed: '1620001.00' }]);
    assert.equal(r.targets.find((t) => t.target === 'Quote!C10')!.failed, 1, 'the total is wrong too');
    const noMoney = await verify(run, { source: WB, plan: { ...plan, observe: plan.observe!.filter((x) => x.target !== 'Lines[Unit price]') }, api, tokens: { manager: 'm' } });
    assert.equal(noMoney.status, 'BLOCKED');
    assert.ok(noMoney.reasons.some((x) => /money output\(s\) not checked/.test(x)));
  } finally { bad.server.close(); }
  const good = fakeApp(); const api2 = await good.start();
  try {
    const st = stage(WB, plan);
    writeFileSync(join(run, 'migration/apply-log.json'), JSON.stringify(await apply(plan, st, api2, { manager: 'm', sales: 's' })));
    const partial = await verify(run, { source: WB, plan: { ...plan, observe: plan.observe!.filter((x) => x.target !== 'Lines[Item name]') }, api: api2, tokens: { manager: 'm' } });
    assert.equal(partial.status, 'PARTIAL');
    assert.equal(partial.summary.unchecked, 3);
  } finally { good.server.close(); }
});

test('migrate refuses another workbook; verify without a migration is BLOCKED', async () => {
  assert.equal(await quiet(() => main(['migrate', run, '--plan', PLAN_FILE, '--source', OTHER])), 4);
  const out = mkdtempSync(join(tmpdir(), 'e2a-p5b-'));
  await quiet(() => main(['draft', WB, '--out', out]));
  const fresh = join(out, readdirSync(out)[0]);
  ownerAnswers(fresh);
  await quiet(() => main(['spec', fresh, '--source', WB]));
  assert.equal(existsSync(join(fresh, 'migration')), false);
  const r = await verify(fresh, { source: WB, plan: loadPlan(PLAN_FILE), api: 'http://127.0.0.1:9', tokens: {} });
  assert.equal(r.status, 'BLOCKED');
  assert.ok(r.reasons.some((x) => /run migrate first/.test(x)));
  rmSync(out, { recursive: true, force: true });
});

test('verify: an approved deviation is counted, not failed; a deviation elsewhere does not hide a failure', async () => {
  const plan = loadPlan(PLAN_FILE);
  const app = fakeApp({ wrongAmountOnLine: 2 }); const api = await app.start();
  try {
    const st = stage(WB, plan);
    writeFileSync(join(run, 'migration/reconciliation.json'), JSON.stringify(st));
    writeFileSync(join(run, 'migration/apply-log.json'), JSON.stringify(await apply(plan, st, api, { manager: 'm', sales: 's' })));
    const approved = { ...plan, deviations: [{ target: 'Lines[Amount]', cells: ['Lines!F3'], decision: 'Q9: one đồng rounding credit (synthetic)' }, { target: 'Quote!C10', decision: 'follows Lines!F3' }] };
    const ok = await verify(run, { source: WB, plan: approved, api, tokens: { manager: 'm' } });
    assert.equal(ok.status, 'VERIFIED');
    assert.equal(ok.summary.deviations, 2);
    assert.deepEqual(ok.targets.find((t) => t.target === 'Lines[Amount]')!.approved, [{ cell: 'Lines!F3', expected: 1620000, observed: '1620001.00', decision: 'Q9: one đồng rounding credit (synthetic)' }]);
    const elsewhere = await verify(run, { source: WB, plan: { ...plan, deviations: [{ target: 'Lines[Amount]', cells: ['Lines!F4'], decision: 'other row' }] }, api, tokens: { manager: 'm' } });
    assert.equal(elsewhere.status, 'BLOCKED');
    assert.deepEqual(validate('parity-report.schema.json', ok), []);
    assert.deepEqual(validate('migration-plan.schema.json', approved), []);
  } finally { app.server.close(); }
});
