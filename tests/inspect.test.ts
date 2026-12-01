import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect } from '../mod.ts';
import type { WorkbookProfile } from '../mod.ts';
import { toR1C1 } from '../src/formulas/families.ts';
import { main } from '../cli.ts';

const P0 = (f: string) => fileURLToPath(new URL(`../research/poc/fixtures/${f}`, import.meta.url));
const P1 = (f: string) => fileURLToPath(new URL(`./fixtures/${f}`, import.meta.url));
const gold = (f: string) => JSON.parse(readFileSync(P0(`${f}.gold.json`), 'utf8'));
const sha = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const region = (p: WorkbookProfile, sheet: string, range: string) => p.workbook.sheets.find((s) => s.name === sheet)!.regions.find((r) => r.range === range)!;
const col = (p: WorkbookProfile, sheet: string, range: string, c: string) => region(p, sheet, range).columns.find((x) => x.col === c)!;
const codes = (p: WorkbookProfile) => [...p.unsupported, ...p.risks].map((x) => `${x.code}${x.where ? ` ${x.where}` : ''}`);

for (const f of ['quotation', 'inventory', 'messy-report', 'hard', 'crosswriter']) {
  test(`structure matches the gold labels: ${f}`, () => {
    const g = gold(f).structure;
    const p = inspect(P0(`${f}.xlsx`));
    assert.deepEqual(p.workbook.sheets.map((s) => s.name), g.sheets);
    assert.deepEqual(p.workbook.sheets.filter((s) => s.state !== 'visible').map((s) => s.name), g.hidden);
    assert.equal(p.formulas.count, g.formulas);
    assert.equal(p.workbook.validations.length, g.validations);
    assert.equal(p.workbook.sheets.reduce((n, s) => n + s.merged, 0), g.merged);
    assert.equal(p.workbook.definedNames.length, g.definedNames);
    assert.equal(p.workbook.tables.length, g.tables);
  });
}

test('the workbook is never changed: same hash and modification time after inspect', () => {
  const file = P0('quotation.xlsx');
  const before = { sha: sha(file), mtime: statSync(file).mtimeMs };
  const p = inspect(file);
  assert.equal(p.source.sha256, before.sha);
  assert.equal(sha(file), before.sha);
  assert.equal(statSync(file).mtimeMs, before.mtime);
});

test('messy sheet: title, two-row header with merged parents, total row, caption, side-by-side tables', () => {
  const p = inspect(P0('messy-report.xlsx'));
  const ranges = p.workbook.sheets[0].regions.map((r) => `${r.range}:${r.kind}`);
  assert.deepEqual(ranges, ['A1:F1:title', 'A3:E9:table', 'A12:C18:table', 'E13:H16:table']);
  const sales = region(p, 'Report', 'A3:E9');
  assert.equal(sales.headerRows, 2);
  assert.equal(sales.totalRow, 9);
  assert.equal(sales.dataRows, 4);
  assert.deepEqual(sales.columns.map((c) => c.name), ['Branch', 'Sales / Target', 'Sales / Actual', 'Result / % of target', 'Result / Grade']);
  assert.equal(region(p, 'Report', 'A12:C18').caption, 'Expenses');
});

test('formula families group copied formulas and keep their R1C1 form', () => {
  const p = inspect(P0('quotation.xlsx'));
  const multi = p.formulas.families.filter((f) => f.count > 1);
  assert.equal(multi.length, 3);
  const amount = multi.find((f) => f.ranges[0] === 'F2:F7')!;
  assert.equal(amount.r1c1, 'ROUND(RC[-2]*RC[-1]*(1-RC[1]),0)');
  assert.deepEqual(amount.categories, ['rounding']);
  assert.equal(inspect(P0('messy-report.xlsx')).formulas.families.filter((f) => f.count > 1).length, 6);
});

test('references: lookup formulas and shared values link columns to the right table', () => {
  assert.match(col(inspect(P0('quotation.xlsx')), 'Lines', 'A1:G7', 'B').refersTo!, /^Items!A \(Item code\) in RG-\d+ by VLOOKUP/);
  assert.match(col(inspect(P0('crosswriter.xlsx')), 'Orders', 'A3:E7', 'A').refersTo!, /^Items!A/);
  assert.equal(col(inspect(P0('crosswriter.xlsx')), 'Items', 'A1:C4', 'A').refersTo, undefined);
  const inv = inspect(P0('inventory.xlsx'));
  assert.match(col(inv, 'In', 'A1:C5', 'A').refersTo!, /^Stock!A/);
  assert.equal(col(inv, 'Stock', 'A1:F5', 'A').candidateKey, true);
  assert.equal(col(inv, 'In', 'A1:C5', 'C').candidateKey, false);
});

test('codes keep their leading zeros', () => {
  assert.equal(col(inspect(P0('quotation.xlsx')), 'Items', 'A1:C4', 'A').leadingZeroCodes, true);
});

test('risks the gold labels name are reported as questions', () => {
  const q = codes(inspect(P0('quotation.xlsx')));
  assert.ok(q.includes('RISK-ERROR-MASKING Lines!E2:E7'), 'missing price falls back to 0');
  assert.ok(q.includes('RISK-LITERAL-CONSTANT Quote!C11'), 'hard-coded VAT');
  assert.ok(q.includes('RISK-HIDDEN-SHEET Items'));
  const h = codes(inspect(P0('hard.xlsx')));
  assert.ok(h.includes('UNS-EXTERNAL-REFERENCE Calc!B3'));
  assert.ok(h.includes('RISK-DYNAMIC-REFERENCE Calc!A9'));
  assert.ok(h.includes('RISK-DYNAMIC-REFERENCE Calc!A10'));
});

test('Vietnamese headers, 1904 dates, "Tổng cộng" total row, no false dynamic-array alarm', () => {
  const p = inspect(P1('vietnamese-1904.xlsx'));
  assert.equal(p.workbook.date1904, true);
  const t = region(p, 'Nhập kho', 'A3:F7');
  assert.equal(t.totalRow, 7);
  assert.deepEqual(t.columns.map((c) => c.name), ['Mã hàng', 'Tên hàng', 'Ngày nhập', 'Số lượng', 'Đơn giá', 'Thành tiền']);
  assert.equal(t.columns[0].candidateKey, true);
  assert.equal(t.columns[0].leadingZeroCodes, true);
  assert.equal(t.columns[2].type, 'date');
  assert.equal(t.columns[3].candidateKey, false, '"Số lượng" (quantity) is not an identifier');
  assert.ok(codes(p).includes('RISK-DATE-1904'));
  assert.ok(!codes(p).includes('RISK-DYNAMIC-ARRAY'));
});

test('macros are reported, never run', () => {
  assert.ok(codes(inspect(P1('macro.xlsm'))).includes('UNS-MACROS'));
});

test('unsafe or broken files are refused with a code', () => {
  const refused = (path: string, limits?: object) => { try { inspect(path, { limits }); return 'accepted'; } catch (e) { return (e as { code: string }).code; } };
  assert.equal(refused(P1('truncated.xlsx')), 'ZIP-NO-DIRECTORY');
  assert.equal(refused(P1('legacy.xls')), 'FILE-CFB');
  assert.equal(refused(P1('not-a-workbook.xlsx')), 'FILE-NOT-XLSX');
  assert.equal(refused(fileURLToPath(new URL('../README.md', import.meta.url))), 'FILE-NOT-XLSX');
  assert.equal(refused(P0('quotation.xlsx'), { maxUncompressedBytes: 1000 }), 'LIMIT-EXPANDED');
  assert.equal(refused(P0('quotation.xlsx'), { maxEntries: 3 }), 'LIMIT-ENTRIES');
});

test('no cell values leave the profile unless samples are asked for', () => {
  const plain = JSON.stringify(inspect(P0('quotation.xlsx')));
  assert.ok(!plain.includes('Desk') && !plain.includes('Q-0001'));
  const withSamples = JSON.stringify(inspect(P0('quotation.xlsx'), { samples: true }));
  assert.ok(withSamples.includes('Desk'));
});

test('R1C1: strings, absolute references, sheet names, column ranges, function names', () => {
  assert.equal(toR1C1('=IF(A1="B2",$C$3,Sheet2!D4)', 1, 1).r1c1, 'IF(RC="B2",R3C3,Sheet2!R[3]C[3])');
  assert.equal(toR1C1("SUM('My Sheet'!A:A)+LOG10(B2)", 2, 2).r1c1, "SUM('My Sheet'!C[-1]:C[-1])+LOG10(RC)");
  assert.equal(toR1C1('A$1*$B2', 3, 3).r1c1, 'R1C[-2]*R[-1]C2');
});

test('CLI: inspect --json exits 0, a refused file exits 3, profile writes manifest and profile', async () => {
  const log = console.log, err = console.error;
  const out: string[] = [];
  console.log = (s: string) => out.push(s);
  console.error = (s: string) => out.push(s);
  try {
    assert.equal(await main(['inspect', P0('quotation.xlsx'), '--json']), 0);
    assert.equal(JSON.parse(out.at(-1)!).schema, 'excel_to_anything_profile@0');
    assert.equal(await main(['inspect', P1('legacy.xls')]), 3);
    assert.equal(await main(['inspect']), 2);
    const dir = mkdtempSync(join(tmpdir(), 'e2a-'));
    assert.equal(await main(['profile', P0('inventory.xlsx'), '--out', dir]), 0);
    const [run] = readdirSync(dir);
    assert.deepEqual(readdirSync(join(dir, run)).sort(), ['manifest.json', 'workbook-profile.json']);
    const manifest = JSON.parse(readFileSync(join(dir, run, 'manifest.json'), 'utf8'));
    assert.equal(manifest.inputs[0].sha256, sha(P0('inventory.xlsx')));
    assert.equal(manifest.redaction, 'no cell values included');
    rmSync(dir, { recursive: true });
  } finally { console.log = log; console.error = err; }
});
