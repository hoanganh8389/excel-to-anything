// The app on a real Postgres: core migrations + app migration, core authentication, actions over HTTP, the
// workbook import, restart. TEST_DATABASE_URL defaults to the docker container of the README.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = process.env.TEST_DATABASE_URL ?? 'postgres://e2a:e2a@127.0.0.1:55433/postgres';
const dbName = `quotation_test_${process.pid}`;
const url = Object.assign(new URL(base), { pathname: `/${dbName}` }).toString();
const workbook = fileURLToPath(new URL('../../../../research/poc/fixtures/quotation.xlsx', import.meta.url));
const appDir = fileURLToPath(new URL('..', import.meta.url));
const ENV = { DATABASE_URL: url, JWT_SECRET: 'test-secret-for-the-example-32chars', OTEL_SDK_DISABLED: 'true', NODE_ENV: 'test' };

let reachable = true;
try { const c = new pg.Client({ connectionString: base, connectionTimeoutMillis: 3000 }); await c.connect(); await c.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`); await c.query(`CREATE DATABASE ${dbName}`); await c.end(); }
catch { reachable = false; }
const skip = !reachable && `no Postgres at ${base} (see README: docker run …)`;
Object.assign(process.env, ENV);

let app: any, users: any, tenantId: string, other: any, sql: pg.Client;
before(async () => {
  if (skip) return;
  const server = await import('../src/server.ts');
  await server.migrate(url);
  const { seed } = await import('../src/dev-users.ts');
  ({ tenantId, users } = await seed(url, 'demo'));
  other = (await seed(url, 'other')).users;
  app = await server.buildApp();
  sql = new pg.Client({ connectionString: url }); await sql.connect();
});
after(async () => {
  if (skip) return;
  await app?.close(); await sql?.end();
  const { closeDb } = await import('@bizcity/platform/db/client'); await closeDb();
  const c = new pg.Client({ connectionString: base }); await c.connect(); await c.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`); await c.end();
});

let n = 0;
async function call(who: { token: string }, method: string, path: string, body?: unknown, key: string | null = `k-${process.pid}-${++n}-xxxx`) {
  const r = await app.inject({ method, url: `/api/v1/quotation${path}`, headers: { authorization: `Bearer ${who.token}`, ...(key && method !== 'GET' ? { 'idempotency-key': key } : {}) }, ...(body !== undefined ? { payload: body } : {}) });
  return r.json() as { ok: boolean; data: any; error?: { code: string; message: string }; meta?: any };
}
const count = async (q: string) => Number((await sql.query(q)).rows[0].n);

test('price list: only the sales manager maintains it', { skip }, async () => {
  const items = { items: [{ itemCode: '00123', name: 'Desk', unitPrice: 1500000 }, { itemCode: '00456', name: 'Chair', unitPrice: 450000 }, { itemCode: '00789', name: 'Lamp', unitPrice: 235000 }] };
  assert.equal((await call(users.alice, 'POST', '/price-items', items)).error?.code, 'FORBIDDEN');
  const r = await call(users.maria, 'POST', '/price-items', items);
  assert.equal(r.data.created, 3);
  assert.match(r.data.items[0].itemId, /^[0-9A-HJKMNP-TV-Z]{26}$/, 'item_id is a ULID');
});

test('AT-1, AT-5, AT-6, AT-7, AT-2 through the API: the quotation of the workbook, same numbers', { skip }, async () => {
  const q = (await call(users.alice, 'POST', '/quotations', { number: 'Q-0001', customer: 'Demo Customer Co.', quoteDate: '2026-12-01' })).data;
  assert.equal(q.validUntil, '2026-12-16');
  for (const [itemCode, qty, discount] of [['00123', 2, 0], ['00456', 4, 0.1], ['00789', 3, 0.05]]) await call(users.alice, 'POST', `/quotations/${q.id}/lines`, { itemCode, qty, discount });
  const got = (await call(users.alice, 'GET', `/quotations/${q.id}`)).data;
  assert.deepEqual(got.lines.map((l: any) => [l.itemName, l.unitPrice, l.amount]), [['Desk', '1500000.00', '3000000.00'], ['Chair', '450000.00', '1620000.00'], ['Lamp', '235000.00', '669750.00']]);
  assert.equal(got.total, '5289750.00');
});

test('AT-6, AT-8: an unpriced item and a 35% discount are refused, nothing written', { skip }, async () => {
  const q = (await call(users.alice, 'POST', '/quotations', { number: 'Q-REF', customer: 'C', quoteDate: '2026-12-01' })).data;
  const before = await count('SELECT count(*) n FROM quotation_lines');
  const a = await call(users.alice, 'POST', `/quotations/${q.id}/lines`, { itemCode: '00999', qty: 1 });
  assert.equal(a.error?.code, 'VALIDATION_ERROR'); assert.match(a.error!.message, /^BR-6/);
  const b = await call(users.alice, 'POST', `/quotations/${q.id}/lines`, { itemCode: '00123', qty: 1, discount: 0.35 });
  assert.match(b.error!.message, /^BR-8/);
  assert.equal(await count('SELECT count(*) n FROM quotation_lines'), before);
});

test('workflow: cannot send without lines, cannot win a draft, sent -> won; a sent quotation is locked', { skip }, async () => {
  const q = (await call(users.bob, 'POST', '/quotations', { number: 'Q-WF', customer: 'C', quoteDate: '2026-12-02' })).data;
  assert.match((await call(users.bob, 'POST', `/quotations/${q.id}/send`, {})).error!.message, /^BR-4/);
  await call(users.bob, 'POST', `/quotations/${q.id}/lines`, { itemCode: '00456', qty: 1 });
  assert.match((await call(users.bob, 'POST', `/quotations/${q.id}/win`, {})).error!.message, /^WORKFLOW/);
  assert.equal((await call(users.bob, 'POST', `/quotations/${q.id}/send`, {})).data.status, 'sent');
  assert.equal((await call(users.bob, 'POST', `/quotations/${q.id}/send`, {})).data.status, 'sent', 'sending twice changes nothing');
  assert.equal((await call(users.bob, 'POST', `/quotations/${q.id}/lines`, { itemCode: '00123', qty: 1 })).error?.code, 'CONFLICT');
  assert.equal((await call(users.bob, 'POST', `/quotations/${q.id}/win`, {})).data.status, 'won');
});

test('roles: salespeople see only their own quotations, the manager sees all, another tenant sees none', { skip }, async () => {
  const mine = (await call(users.bob, 'GET', '/quotations')).data.items.map((q: any) => q.number);
  assert.deepEqual(mine, ['Q-WF']);
  const aliceQuote = (await call(users.alice, 'GET', '/quotations')).data.items.find((q: any) => q.number === 'Q-0001');
  assert.equal((await call(users.bob, 'GET', `/quotations/${aliceQuote.id}`)).error?.code, 'NOT_FOUND');
  assert.equal((await call(users.maria, 'GET', `/quotations/${aliceQuote.id}`)).data.total, '5289750.00');
  assert.ok((await call(users.maria, 'GET', '/quotations')).data.items.length >= 3);
  assert.equal((await call(other.maria, 'GET', '/quotations')).data.items.length, 0);
  assert.equal((await call(other.maria, 'GET', `/quotations/${aliceQuote.id}`)).error?.code, 'NOT_FOUND');
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/quotation/quotations' })).json().error.code, 'UNAUTHORIZED');
});

test('idempotency and evidence come from the core: a replay writes nothing, every write has an audit record', { skip }, async () => {
  const body = { number: 'Q-IDEM', customer: 'C', quoteDate: '2026-12-03' };
  const a = await call(users.alice, 'POST', '/quotations', body, 'same-key-0001');
  const b = await call(users.alice, 'POST', '/quotations', body, 'same-key-0001');
  assert.equal(b.meta.idempotency, 'replayed');
  assert.equal(b.data.id, a.data.id);
  assert.equal(await count("SELECT count(*) n FROM quotations WHERE number = 'Q-IDEM'"), 1);
  assert.ok(a.meta.receipt?.evidenceId, 'evidence receipt');
  assert.equal(await count(`SELECT count(*) n FROM audit_logs WHERE action = 'quotation.quotation.create' AND tenant_id = ${tenantId} AND idempotency_key = 'same-key-0001'`), 1);
  assert.equal(await count(`SELECT count(*) n FROM event_outbox WHERE type = 'quotation.quotation.created'`) >= 1, true);
});

test('excel-to-anything migrate + verify on the running app: VERIFIED, rerun replays, a wrong value BLOCKS', { skip }, async () => {
  const { main } = await import('../../../../cli.ts');
  const { ownerAnswers } = await import('../spec/make-spec.ts');
  const { loadPlan } = await import('../../../../src/migration/stage.ts');
  const { verify } = await import('../../../../src/verification/parity.ts');
  const quiet = async <T>(fn: () => Promise<T>) => { const l = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = l; } };
  const planFile = fileURLToPath(new URL('../migration-plan.json', import.meta.url));
  // the run folder: draft → the owner's answers → spec (as spec/make-spec.ts does)
  const out = mkdtempSync(join(tmpdir(), 'quotation-run-'));
  assert.equal(await quiet(() => main(['draft', workbook, '--out', out])), 0);
  const run = join(out, readdirSync(out)[0]);
  ownerAnswers(run);
  assert.equal(await quiet(() => main(['spec', run, '--source', workbook])), 0);
  // a separate tenant so the earlier tests' Q-0001 does not collide
  const t3 = (await (await import('../src/dev-users.ts')).seed(url, 'import')).users;
  await app.listen({ port: 0, host: '127.0.0.1' });
  const api = `http://127.0.0.1:${app.server.address().port}`;
  const migrate = (...extra: string[]) => quiet(() => main(['migrate', run, '--plan', planFile, '--source', workbook, ...extra]));
  assert.equal(await migrate(), 0, 'dry-run');
  const tenant3 = (await sql.query("SELECT id FROM tenants WHERE code = 'import'")).rows[0].id;
  assert.equal(await count(`SELECT count(*) n FROM quotations WHERE tenant_id = ${tenant3}`), 0, 'the dry-run sent nothing');
  const tokens = ['--api', api, '--token', `manager=${t3.maria.token}`, '--token', `sales=${t3.alice.token}`];
  assert.equal(await migrate('--apply', ...tokens), 0);
  assert.equal(await migrate('--apply', ...tokens), 0);
  const log = JSON.parse(readFileSync(join(run, 'migration/apply-log.json'), 'utf8'));
  assert.equal(log.replayed, log.sent, 'every call of the rerun is a replay');
  assert.equal(await count(`SELECT count(*) n FROM quotations WHERE tenant_id = ${tenant3}`), 1);
  assert.equal(await count(`SELECT count(*) n FROM quotation_lines WHERE tenant_id = ${tenant3}`), 3);
  assert.match((await sql.query(`SELECT source_ref FROM quotation_lines WHERE tenant_id = ${tenant3} ORDER BY line_no LIMIT 1`)).rows[0].source_ref, /^[0-9a-f]{12}:Lines!2$/);
  const opts = { source: workbook, plan: loadPlan(planFile), api, tokens: { manager: t3.maria.token } };
  const good = await verify(run, opts);
  assert.equal(good.status, 'VERIFIED', JSON.stringify(good.reasons));
  assert.deepEqual(good.summary, { inScope: 20, checked: 11, passed: 11, failed: 0, deviations: 0, excluded: 9, unchecked: 0 });
  await sql.query(`UPDATE quotation_lines SET amount = amount + 1 WHERE tenant_id = ${tenant3} AND line_no = 2`);
  const bad = await verify(run, opts);
  assert.equal(bad.status, 'BLOCKED');
  assert.deepEqual(bad.targets.find((t) => t.target === 'Lines[Amount]')!.failures, [{ cell: 'Lines!F3', expected: 1620000, observed: '1620001.00' }]);
  await sql.query(`UPDATE quotation_lines SET amount = amount - 1 WHERE tenant_id = ${tenant3} AND line_no = 2`);
  rmSync(out, { recursive: true, force: true });
});

test('restart: a new server process sees the same data', { skip }, async () => {
  const start = () => new Promise<{ stop: () => void; port: number }>((resolve, reject) => {
    const p = spawn(process.execPath, ['src/server.ts'], { cwd: appDir, env: { ...process.env, ...ENV, PORT: '0' } });
    let out = '';
    p.stdout.on('data', (d) => { out += d; const m = /127\.0\.0\.1:(\d+)/.exec(out); if (m && Number(m[1]) > 0) resolve({ stop: () => p.kill(), port: Number(m[1]) }); });
    p.on('exit', (code) => reject(new Error(`server exited ${code}: ${out}`)));
    setTimeout(() => reject(new Error(`server did not start: ${out}`)), 20000);
  });
  const get = async (port: number) => (await (await fetch(`http://127.0.0.1:${port}/api/v1/quotation/quotations`, { headers: { authorization: `Bearer ${users.maria.token}` } })).json()) as any;
  const s1 = await start();
  const before = (await get(s1.port)).data.items;
  s1.stop();
  const s2 = await start();
  const afterRestart = (await get(s2.port)).data.items;
  s2.stop();
  assert.ok(before.length >= 3);
  assert.deepEqual(afterRestart, before);
});
