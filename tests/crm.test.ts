// CRM: identities instead of names, duplicates kept once, look-alikes sent to a person, a contact spine
// that resolves identities (an in-memory open-cake following cake.contact.resolve), and the shape of the
// real blocker (the server answers 501 for resolve today).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toSpec } from 'clone-everything';
import { loadPlan, stage, normalizePhone } from '../src/migration/stage.ts';
import { apply, render } from '../src/migration/apply.ts';
import { extract, inspect } from '../mod.ts';
import { main } from '../cli.ts';
import { validate } from './helpers.ts';

const CRM = fileURLToPath(new URL('./fixtures/crm.xlsx', import.meta.url));
const PLAN = fileURLToPath(new URL('../examples/crm/migration-plan.json', import.meta.url));

test('phones become E.164, e-mails lower case; junk is refused', () => {
  assert.deepEqual(['0912 000 001', '+84912000001', '84912000001', '912000001', '0084912000001', '(091) 200-0001', '12345'].map(normalizePhone),
    ['+84912000001', '+84912000001', '+84912000001', '+84912000001', '+84912000001', '+84912000001', null]);
});

test('identity rules: duplicate kept once, same name ≠ same person, look-alike to review, no identity refused', () => {
  const st = stage(CRM, loadPlan(PLAN));
  const c = st.tables[0];
  assert.deepEqual([c.sourceRows, c.accepted, c.rejected], [7, 3, 4]);
  const by = Object.fromEntries(c.rows.map((r) => [r.ref, [r.status, r.reason ?? '']]));
  assert.deepEqual(by['Contacts!3'], ['rejected', 'duplicate of Contacts!2 (same phone)'], 'accents and case do not make a new person');
  assert.equal(by['Contacts!4'][0], 'accepted');
  assert.equal(by['Contacts!5'][0], 'accepted', 'same name, different phone: two people');
  assert.match(by['Contacts!6'][1], /no identity: needs phone or email \(a name is not an identity\)/);
  assert.equal(by['Contacts!7'][1], 'needs review: shares phone with Contacts!4 but the name differs');
  assert.match(by['Contacts!8'][1], /"12345" is not a phone number/);
  assert.equal(c.rows.find((r) => r.ref === 'Contacts!3')!.duplicateOf, 'Contacts!2');
  assert.equal(st.tables[1].accepted, 3, 'deals reference accepted contacts by phone');
  assert.deepEqual(validate('reconciliation.schema.json', st), []);
  assert.deepEqual(validate('migration-plan.schema.json', loadPlan(PLAN)), []);
});

test('a sheet of text data keeps its rows (one header row); a status column becomes a workflow question', async () => {
  const p = inspect(CRM);
  const contacts = p.workbook.sheets[0].regions[0];
  assert.deepEqual([contacts.headerRows, contacts.dataRows], [1, 7]);
  assert.deepEqual(contacts.columns.map((c) => c.name), ['Name', 'Phone', 'Email', 'Company', 'Source', 'Status']);
  const x = await extract(CRM);
  assert.ok(x.context.questions.some((q) => q.ask.startsWith('Contacts[Status] looks like a workflow')));
});

test('the drafted document routes to the CRM kit', async () => {
  const out = mkdtempSync(join(tmpdir(), 'e2a-crm-'));
  const log = console.log; console.log = () => {};
  try { assert.equal(await main(['draft', CRM, '--out', out]), 0); } finally { console.log = log; }
  const doc = readFileSync(join(out, readdirSync(out)[0], 'business-doc.md'), 'utf8');
  assert.equal(toSpec(doc).route.kit, 'opensilk-crm-kit');
});

test('body templates: empty identities are dropped, nothing invented', () => {
  const tpl = loadPlan(PLAN).tables[0].target!.bodyTemplate;
  assert.deepEqual(render(tpl, { name: 'Trần Thị Bình', phone: '+84911111111' }), { displayName: 'Trần Thị Bình', identities: [{ channel: 'phone', scope: 'global', externalId: '+84911111111' }] });
});

function fakeCake(mode: 'resolve' | 'not-on-server') {
  const byIdentity = new Map<string, string>(), replies = new Map<string, unknown>();
  const bodies: any[] = [];
  let n = 0;
  const server = http.createServer((req, res) => {
    let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => {
      const send = (x: unknown, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
      if (mode === 'not-on-server') return send({ ok: false, error: { code: 'CAPABILITY_MISSING', message: 'Máy chủ chưa có cake.contact.resolve.', details: { reason: 'CAKE_NOT_ON_SERVER' } } }, 501);
      const key = req.headers['idempotency-key'] as string;
      if (replies.has(key)) return send({ ...(replies.get(key) as object), meta: { idempotency: 'replayed' } });
      const input = JSON.parse(b); bodies.push(input);
      const keys = input.identities.map((i: any) => `${i.channel}:${i.scope}:${i.externalId}`);
      const found = keys.map((k: string) => byIdentity.get(k)).find(Boolean);
      const contactId = found ?? `01CONTACT${String(++n).padStart(17, '0')}`;
      for (const k of keys) byIdentity.set(k, contactId);
      const reply = { ok: true, data: { contactId, created: !found, confidence: 'high' } };
      replies.set(key, reply); send(reply);
    });
  });
  return { server, bodies, start: () => new Promise<string>((r) => server.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${(server.address() as any).port}`))) };
}

test('apply to a contact spine: three contacts, stable ids, a rerun replays, no name-only or look-alike row is sent', async () => {
  const plan = loadPlan(PLAN), st = stage(CRM, plan);
  const cake = fakeCake('resolve'); const api = await cake.start();
  try {
    const first = await apply(plan, st, api, { crm: 't' });
    assert.deepEqual([first.sent, first.replayed, first.failed], [3, 0, 0]);
    const ids = first.rows.map((r) => r.id);
    assert.equal(new Set(ids).size, 3);
    assert.ok(!cake.bodies.some((b) => /Phạm Hoa|Lê Minh|Bad Phone|Nguyen Van An/.test(b.displayName)));
    assert.deepEqual(cake.bodies[0].identities, [{ channel: 'phone', scope: 'global', externalId: '+84912000001' }, { channel: 'email', scope: 'global', externalId: 'an@demo.example' }]);
    const again = await apply(plan, st, api, { crm: 't' });
    assert.deepEqual([again.sent, again.replayed], [3, 3]);
    assert.deepEqual(again.rows.map((r) => r.id), ids, 'the same contact_id for the same row');
  } finally { cake.server.close(); }
});

test('the real blocker: resolve not on the server → the migration stops at the first row and says why', async () => {
  const plan = loadPlan(PLAN), st = stage(CRM, plan);
  const cake = fakeCake('not-on-server'); const api = await cake.start();
  try {
    const log = await apply(plan, st, api, { crm: 't' });
    assert.deepEqual([log.sent, log.failed], [0, 1]);
    assert.match(log.rows[0].error!, /501 CAPABILITY_MISSING Máy chủ chưa có cake\.contact\.resolve/);
  } finally { cake.server.close(); }
});
