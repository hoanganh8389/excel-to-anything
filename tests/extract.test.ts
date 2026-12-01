import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extract, recalculate, inspect } from '../mod.ts';
import type { Extraction } from '../mod.ts';
import { analyze } from '../src/inspect.ts';
import { validate } from './helpers.ts';
import { main } from '../cli.ts';

const P0 = (f: string) => fileURLToPath(new URL(`../research/poc/fixtures/${f}`, import.meta.url));
const P1 = (f: string) => fileURLToPath(new URL(`./fixtures/${f}`, import.meta.url));
const rule = (x: Extraction, target: string) => x.evidence.evidence.find((e) => e.kind === 'formula' && e.target === target)!;
const codes = (x: Extraction) => x.audit.findings.map((f) => `${f.code}${f.where ? ` ${f.where}` : ''}`);
const colNum = (s: string) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);

test('the shipped engine reproduces every gold value of the P0 fixtures', async () => {
  for (const f of ['quotation', 'stale-cache', 'inventory', 'messy-report', 'hard', 'crosswriter']) {
    const gold = JSON.parse(readFileSync(P0(`${f}.gold.json`), 'utf8'));
    const a = analyze(P0(`${f}.xlsx`));
    const external = a.profile.formulas.families
      .filter((x) => x.flags.includes('external-reference'))
      .map((x) => { const m = /^([A-Z]+)(\d+)$/.exec(x.ranges[0])!; return { sheet: x.sheet, row: +m[2], col: colNum(m[1]) }; });
    const engine = await recalculate(a.workbook.data, external, [], a.profile.workbook.date1904);
    for (const [ref, want] of Object.entries(gold.cells)) {
      const [sheet, cell] = ref.split('!');
      const m = /^([A-Z]+)(\d+)$/.exec(cell)!;
      const got = engine.value({ sheet, row: +m[2], col: colNum(m[1]) });
      if (typeof want === 'number') assert.ok(typeof got === 'number' && Math.abs(got - want) < 1e-9 * Math.max(1, Math.abs(want)), `${f} ${ref}: ${got} vs ${want}`);
      else assert.equal(got, want, `${f} ${ref}`);
    }
  }
});

test('rules read in column names, with their inputs and lineage', async () => {
  const x = await extract(P0('quotation.xlsx'));
  const amount = rule(x, 'Lines[Amount]');
  assert.equal(amount.reads, 'Lines[Amount] = ROUND([Qty]*[Unit price]*(1-[Discount]),0)');
  assert.equal(amount.r1c1, 'ROUND(RC[-2]*RC[-1]*(1-RC[1]),0)');
  for (const i of ['Lines[Qty]', 'Lines[Discount]', 'Items[Unit price]', 'Lines[Item code]']) assert.ok(amount.inputs!.includes(i), i);
  assert.ok(!amount.inputs!.some((i) => /!A1$/.test(i)), 'header cells are not inputs');
  assert.equal(amount.recalc!.differsFromCache, 0);
  assert.equal(amount.recalc!.matchesCache, 6);
  const total = x.evidence.evidence.find((e) => e.range === 'C10')!;
  assert.equal(total.reads, 'Quote!C10 = SUMIFS(Lines[Amount],Lines[Quote no],[Quote no])');
  assert.ok(total.via!.length > 0, 'the total depends on the amount family');
  const reads = x.evidence.evidence.map((e) => e.reads);
  assert.ok(reads.includes('Lines[Discount]: decimal between 0 and 0.3'));
  assert.ok(reads.includes('Quote[Status]: one of "Draft,Sent,Won,Lost"'));
  assert.ok(reads.includes('Lines[Item code] refers to Items[Item code]'));
  const inv = await extract(P0('inventory.xlsx'));
  assert.equal(rule(inv, 'Stock[Closing]').reads, 'Stock[Closing] = [Opening]+[In]-[Out]');
  assert.equal(rule(inv, 'Stock[In]').reads, 'Stock[In] = SUMIFS(In[Qty],In[Item],[Item])');
});

test('several tables on one sheet get distinct names (caption, else sheet#n)', async () => {
  const x = await extract(P0('messy-report.xlsx'));
  const reads = x.evidence.evidence.map((e) => e.reads);
  assert.ok(reads.includes('Expenses[Branch] refers to Report#1[Branch]'));
  assert.ok(reads.includes('Report#1[Sales / Target total] = SUBTOTAL(9,Report#1[Sales / Target])'));
  assert.ok(reads.includes('Report#3[Rent] = SUMIFS(Expenses[Amount],Expenses[Branch],[Branch],Expenses[Category],"Rent")'));
  const cw = (await extract(P0('crosswriter.xlsx'))).evidence.evidence.map((e) => e.reads);
  assert.ok(cw.includes('Orders[Price] = IFERROR(VLOOKUP([Code],Items,3,FALSE),0)'), 'a range over a whole table is the table');
});

test('poisoned saved values are caught in every formula family; a clean file raises nothing', async () => {
  const bad = await extract(P0('stale-cache.xlsx'));
  const formulas = bad.evidence.evidence.filter((e) => e.kind === 'formula');
  for (const e of formulas) assert.equal(e.recalc!.differsFromCache, e.recalc!.checked, `${e.id} ${e.reads}`);
  assert.equal(codes(bad).filter((c) => c.startsWith('RISK-STALE-CACHE')).length, formulas.length);
  const good = await extract(P0('quotation.xlsx'));
  assert.equal(codes(good).filter((c) => c.startsWith('RISK-STALE-CACHE')).length, 0);
});

test('unsupported parts are excluded and reported, not guessed', async () => {
  const h = await extract(P0('hard.xlsx'));
  assert.equal(h.evidence.evidence.find((e) => e.range === 'B3')!.state, 'unsupported');
  assert.deepEqual(h.evidence.engine.excluded, ['Calc!B3']);
  assert.ok(codes(h).includes('RISK-CIRCULAR Calc!B1'));
  assert.ok(!codes(h).some((c) => c.startsWith('RISK-STALE-CACHE')), 'a loop is not reported as a stale value');
  assert.equal(h.evidence.evidence.find((e) => e.range === 'A9')!.recalc!.matchesCache, 1, 'INDIRECT recalculates');
  const u = await extract(P1('udf-stale.xlsx'));
  assert.equal(rule(u, 'Orders[Score]').state, 'unsupported');
  assert.ok(codes(u).includes('UNS-UNKNOWN-FUNCTION Orders!E2:E3'));
  assert.ok(codes(u).includes('RISK-STALE-CACHE Orders!H1'));
  assert.ok(!codes(u).includes('RISK-STALE-CACHE Orders!E2:E3'));
});

test('questions are ordered by impact and point to evidence', async () => {
  const x = await extract(P0('quotation.xlsx'));
  const q = x.context.questions;
  assert.equal(q[0].impact, 'money');
  const order = { money: 0, identity: 1, workflow: 2, other: 3 };
  for (let i = 1; i < q.length; i++) assert.ok(order[q[i - 1].impact] <= order[q[i].impact]);
  assert.ok(q.some((y) => /fallback/.test(y.ask) && y.evidence.length > 0));
  assert.ok(q.some((y) => /0\.08/.test(y.ask) && y.impact === 'money'), 'a hard-coded rate is a money question');
  assert.match(x.questions, /^# Questions about quotation\.xlsx/);
});

test('no cell values in evidence, audit, context or questions', async () => {
  const x = await extract(P0('quotation.xlsx'));
  const text = JSON.stringify([x.evidence, x.audit, x.context]) + x.questions;
  for (const v of ['Desk', 'Chair', 'Lamp', 'Q-0001', '1500000', '00123']) assert.ok(!text.includes(v), v);
});

test('the context pack is smaller than the workbook it describes', async () => {
  for (const f of ['quotation', 'inventory', 'messy-report', 'hard']) {
    const x = await extract(P0(`${f}.xlsx`));
    assert.ok(x.sizes.contextBytes < x.sizes.workbookXmlBytes, `${f}: ${x.sizes.contextBytes} vs ${x.sizes.workbookXmlBytes}`);
  }
  if (existsSync(P0('large.xlsx'))) {
    const x = await extract(P0('large.xlsx'));
    assert.ok(x.sizes.ratio < 0.001, `large: ratio ${x.sizes.ratio}`);
  }
});

test('outputs match their contracts', async () => {
  for (const f of [P0('quotation.xlsx'), P0('hard.xlsx'), P0('messy-report.xlsx'), P1('udf-stale.xlsx'), P1('vietnamese-1904.xlsx')]) {
    const x = await extract(f);
    assert.deepEqual(validate('excel-evidence.schema.json', x.evidence), [], `${f} evidence`);
    assert.deepEqual(validate('business-context.schema.json', x.context), [], `${f} context`);
    assert.deepEqual(validate('workbook-profile.schema.json', x.profile), [], `${f} profile`);
  }
});

test('CLI extract writes the run folder and leaves the workbook untouched', async () => {
  const file = P0('inventory.xlsx');
  const sha = () => createHash('sha256').update(readFileSync(file)).digest('hex');
  const before = { sha: sha(), mtime: statSync(file).mtimeMs };
  const dir = mkdtempSync(join(tmpdir(), 'e2a-'));
  const log = console.log;
  console.log = () => {};
  try { assert.equal(await main(['extract', file, '--out', dir]), 0); } finally { console.log = log; }
  const [run] = readdirSync(dir);
  assert.deepEqual(readdirSync(join(dir, run)).sort(), ['audit-report.json', 'business-context.json', 'excel-evidence.json', 'manifest.json', 'questions.md', 'workbook-profile.json']);
  assert.equal(JSON.parse(readFileSync(join(dir, run, 'manifest.json'), 'utf8')).tools.engine, 'formualizer 0.16.0');
  assert.equal(sha(), before.sha);
  assert.equal(statSync(file).mtimeMs, before.mtime);
  rmSync(dir, { recursive: true });
  assert.equal(inspect(file).source.sha256, before.sha);
});
