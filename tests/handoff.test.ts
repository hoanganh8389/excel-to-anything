import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDoc } from 'clone-everything';
import { extract } from '../mod.ts';
import { draftBusinessDoc } from '../src/handoff/draft.ts';
import { gate } from '../src/handoff/gate.ts';
import { main } from '../cli.ts';
import { validate } from './helpers.ts';
import { answerQuotation } from './answers.ts';

const P0 = (f: string) => fileURLToPath(new URL(`../research/poc/fixtures/${f}`, import.meta.url));
const P1 = (f: string) => fileURLToPath(new URL(`./fixtures/${f}`, import.meta.url));
const CE = (f: string) => new URL(`../node_modules/clone-everything/contracts/${f}`, import.meta.url);
const section = (md: string, title: string) => { const s = md.indexOf(`## ${title}`); if (s < 0) return ''; const e = md.indexOf('\n## ', s + 3); return md.slice(s, e < 0 ? undefined : e); };
const items = (md: string, title: string) => section(md, title).split('\n').filter((l) => l.startsWith('- '));

async function quiet<T>(fn: () => Promise<T>): Promise<T> {
  const log = console.log, err = console.error;
  console.log = () => {}; console.error = () => {};
  try { return await fn(); } finally { console.log = log; console.error = err; }
}
async function draftRun(file: string): Promise<string> {
  const out = mkdtempSync(join(tmpdir(), 'e2a-p3-'));
  assert.equal(await quiet(() => main(['draft', file, '--out', out])), 0);
  return join(out, readdirSync(out)[0]);
}

test('draft: the workbook becomes a Clone Everything document; only placeholders keep it from READY', async () => {
  const d = draftBusinessDoc(await extract(P0('quotation.xlsx')));
  const md = d.markdown;
  assert.deepEqual(items(md, 'Master data'), ['- item (from Items: Item code, Name, Unit price)']);
  assert.deepEqual(items(md, 'Records'), ['- Lines: Quote no, Item code (item), Item name, Qty, Unit price, Amount, Discount', '- Quote: Quote no, Date, Valid until, Status']);
  assert.deepEqual(items(md, 'Workflow'), ['- Quote: Draft -> Sent -> Won -> Lost']);
  const rules = items(md, 'Business rules');
  assert.equal(rules.length, 8);
  assert.ok(rules.every((r) => /\(EV-\d{3}\)$/.test(r)), 'every rule names its evidence');
  assert.ok(rules.includes('- BR-7: Lines[Amount] = ROUND([Qty]*[Unit price]*(1-[Discount]),0) (EV-007)'));
  assert.ok(rules.includes('- BR-8: Lines[Discount] must be decimal between 0 and 0.3 (EV-009)'));
  assert.equal(items(md, 'Acceptance tests').length, rules.length, 'one test per rule');
  const ce = checkDoc(md);
  assert.deepEqual(ce.findings.filter((f) => f.level === 'error').map((f) => f.code), ['CE-PLACEHOLDER']);
  assert.ok(d.trace.links.some((l) => l.id === 'BR-7' && l.evidence[0] === 'EV-007' && l.where[0] === 'Lines!F2:F7'));
  assert.deepEqual(validate('traceability.schema.json', d.trace), []);
});

test('draft: summaries become reports, unsupported parts go out of scope, never into rules', async () => {
  const messy = draftBusinessDoc(await extract(P0('messy-report.xlsx'))).markdown;
  assert.deepEqual(items(messy, 'Reports'), ['- Report#3: Rent, Travel avg, Count by Branch (EV-003, EV-004, EV-005)']);
  assert.deepEqual(items(messy, 'Master data'), ['- branch']);
  const hard = draftBusinessDoc(await extract(P0('hard.xlsx'))).markdown;
  assert.ok(!items(hard, 'Business rules').some((r) => /Prices 2025/.test(r)));
  assert.ok(items(hard, 'Out of scope').some((r) => /Calc!B3 = \[Prices 2025\.xlsx\]Sheet1!A1\*2: not recalculated \(reads another workbook\)/.test(r)));
  const udf = draftBusinessDoc(await extract(P1('udf-stale.xlsx'))).markdown;
  assert.ok(!items(udf, 'Business rules').some((r) => /MYSCORE/.test(r)));
  assert.ok(items(udf, 'Out of scope').some((r) => /MYSCORE.*unsupported function/.test(r)));
  const vn = draftBusinessDoc(await extract(P1('vietnamese-1904.xlsx'))).markdown;
  assert.deepEqual(items(vn, 'Records'), ['- Nhập kho: Mã hàng (item), Tên hàng, Ngày nhập, Số lượng, Đơn giá, Thành tiền']);
});

test('gate: closed while placeholders or money / identity questions are open (exit 4)', async () => {
  const dir = await draftRun(P0('quotation.xlsx'));
  const g = gate(dir);
  assert.equal(g.ready, false);
  assert.ok(g.findings.some((f) => f.code === 'CE-PLACEHOLDER'));
  assert.equal(g.questions.blocking, 4);
  assert.equal(await quiet(() => main(['check', dir])), 4);
  assert.equal(await quiet(() => main(['spec', dir])), 4);
  assert.ok(!existsSync(join(dir, '.clone')), 'nothing is specified while the gate is closed');
  rmSync(dir, { recursive: true });
});

test('gate open after the answers; spec writes a BusinessSpec that passes Clone Everything\'s schemas', async () => {
  const dir = await draftRun(P0('quotation.xlsx'));
  answerQuotation(dir);
  const g = gate(dir, { source: P0('quotation.xlsx') });
  assert.equal(g.ready, true, JSON.stringify(g.findings));
  assert.equal(g.questions.blocking, 0);
  assert.equal(await quiet(() => main(['spec', dir, '--source', P0('quotation.xlsx')])), 0);
  const spec = JSON.parse(readFileSync(join(dir, '.clone/business-spec.json'), 'utf8'));
  assert.equal(spec.schema, 'clone_everything_spec@2');
  assert.deepEqual(validate(CE('business-spec.schema.json'), spec), []);
  assert.deepEqual(validate(CE('build-report.schema.json'), JSON.parse(readFileSync(join(dir, '.clone/build-report.json'), 'utf8'))), []);
  assert.match(readFileSync(join(dir, '.clone/acceptance-tests.md'), 'utf8'), /AT-7/);
  const trace = JSON.parse(readFileSync(join(dir, 'traceability.json'), 'utf8'));
  assert.deepEqual(validate('traceability.schema.json', trace), []);
  const br7 = trace.links.find((l: { id: string }) => l.id === 'BR-7');
  assert.deepEqual([br7.evidence, br7.where], [['EV-007'], ['Lines!F2:F7']]);
  const at7 = trace.links.find((l: { id: string }) => l.id === 'AT-7');
  assert.deepEqual(at7.evidence, ['EV-007'], 'a test traces to the workbook through its rule');
  const ev = JSON.parse(readFileSync(join(dir, 'excel-evidence.json'), 'utf8')).evidence;
  assert.equal(ev.find((e: { id: string }) => e.id === 'EV-007').state, 'confirmed');
  assert.equal(ev.find((e: { id: string }) => e.id === 'EV-011').state, 'inferred', 'evidence no rule cites stays as it was');
  rmSync(dir, { recursive: true });
});

test('gate: every rule needs evidence or "(new requirement)"; every test needs a real rule', async () => {
  const dir = await draftRun(P0('quotation.xlsx'));
  answerQuotation(dir);
  const doc = readFileSync(join(dir, 'business-doc.md'), 'utf8');
  const put = (text: string) => writeFileSync(join(dir, 'business-doc.md'), text);
  put(doc.replace('## Acceptance tests', '- BR-9: Discount above 10% needs a manager\n\n## Acceptance tests'));
  assert.ok(gate(dir).findings.some((f) => f.code === 'E2A-PROVENANCE' && /BR-9/.test(f.message)));
  put(doc.replace('## Acceptance tests', '- BR-9: Discount above 10% needs a manager (new requirement)\n\n## Acceptance tests'));
  assert.equal(gate(dir).ready, true);
  put(doc.replace('(EV-007)', '(EV-999)'));
  assert.ok(gate(dir).findings.some((f) => f.code === 'E2A-PROVENANCE' && /EV-999/.test(f.message)));
  put(doc.replace('(BR-7).', '(BR-42).'));
  assert.ok(gate(dir).findings.some((f) => f.code === 'E2A-PROVENANCE' && /BR-42/.test(f.message)));
  rmSync(dir, { recursive: true });
});

test('gate: rules may not cite unsupported evidence; a changed workbook closes the gate', async () => {
  const dir = await draftRun(P0('hard.xlsx'));
  const doc = readFileSync(join(dir, 'business-doc.md'), 'utf8');
  const ext = JSON.parse(readFileSync(join(dir, 'excel-evidence.json'), 'utf8')).evidence.find((e: { range: string }) => e.range === 'B3').id;
  writeFileSync(join(dir, 'business-doc.md'), doc.replace('## Acceptance tests', `- BR-99: price from last year (${ext})\n\n## Acceptance tests`));
  assert.ok(gate(dir).findings.some((f) => f.code === 'E2A-UNSUPPORTED'));
  assert.ok(gate(dir, { source: P0('quotation.xlsx') }).findings.some((f) => f.code === 'E2A-SOURCE-CHANGED'));
  rmSync(dir, { recursive: true });
});

test('draft from a run folder never overwrites the person\'s document without --force', async () => {
  const dir = await draftRun(P0('inventory.xlsx'));
  writeFileSync(join(dir, 'business-doc.md'), '# App: edited by a person\n');
  assert.equal(await quiet(() => main(['draft', dir])), 2);
  assert.equal(readFileSync(join(dir, 'business-doc.md'), 'utf8'), '# App: edited by a person\n');
  assert.equal(await quiet(() => main(['draft', dir, '--force'])), 0);
  assert.match(readFileSync(join(dir, 'business-doc.md'), 'utf8'), /^# App: Inventory/);
  rmSync(dir, { recursive: true });
});
