// What each reader exposes about workbook structure, compared with the gold labels.
// null = the reader does not expose it (not counted as wrong, reported as a gap).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const dir = new URL('../', import.meta.url);
const FIXTURES = ['quotation', 'inventory', 'messy-report', 'hard', 'large', 'crosswriter'];
const KEYS = ['sheets', 'hidden', 'formulas', 'validations', 'merged', 'definedNames', 'tables'];
const path = (f) => fileURLToPath(new URL(`fixtures/${f}.xlsx`, dir));

const readers = {
  async exceljs(f) {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path(f));
    let formulas = 0, validations = new Set(), merged = 0, tables = 0, leadingZero = null;
    wb.eachSheet((ws) => {
      ws.eachRow((row) => row.eachCell((c) => { if (c.formula || c.sharedFormula) formulas++; }));
      for (const [addr, dv] of Object.entries(ws.dataValidations.model ?? {})) validations.add(`${ws.name}:${JSON.stringify(dv)}`);
      merged += Object.keys(ws._merges ?? {}).length;
      tables += Object.keys(ws.tables ?? {}).length;
    });
    if (f === 'quotation') leadingZero = wb.getWorksheet('Lines').getCell('B2').value === '00123';
    return { sheets: wb.worksheets.map((w) => w.name), hidden: wb.worksheets.filter((w) => w.state !== 'visible').map((w) => w.name), formulas,
      validations: validations.size, merged, definedNames: (wb.definedNames.model ?? []).length, tables, leadingZero };
  },
  async sheetjs(f) {
    const XLSX = require('xlsx');
    const wb = XLSX.readFile(path(f), { cellFormula: true, cellNF: true, bookVBA: false, sheetStubs: true }); // without sheetStubs, formula cells with no cached value are dropped
    let formulas = 0, merged = 0;
    for (const n of wb.SheetNames) { const ws = wb.Sheets[n]; for (const k of Object.keys(ws)) if (!k.startsWith('!') && ws[k].f) formulas++; merged += (ws['!merges'] ?? []).length; }
    return { sheets: wb.SheetNames, hidden: (wb.Workbook?.Sheets ?? []).filter((s) => s.Hidden).map((s) => s.name), formulas,
      validations: null, merged, definedNames: (wb.Workbook?.Names ?? []).length, tables: null,
      leadingZero: f === 'quotation' ? wb.Sheets.Lines.B2.v === '00123' : null };
  },
  async formualizer(f) {
    const mod = await import('formualizer');
    await mod.default();
    const wb = mod.Workbook.fromXlsxBytes(new Uint8Array(readFileSync(path(f))));
    const sheets = wb.sheetNames();
    return { sheets, hidden: null, formulas: null, validations: null, merged: null,
      definedNames: wb.getNamedRanges().length, tables: wb.getTables().length,
      leadingZero: f === 'quotation' ? wb.sheet('Lines').getValue(2, 2) === '00123' : null };
  },
  async ironcalc(f) {
    const { Model } = require('@ironcalc/nodejs');
    const m = Model.fromXlsx(path(f), 'en', 'UTC');
    const props = m.getWorksheetsProperties();
    let formulas = 0;
    for (const [s, r, c] of m.getAllCells()) if (m.getCellFormula(s, r, c)) formulas++;
    return { sheets: props.map((p) => p.name), hidden: props.filter((p) => p.state !== 'visible').map((p) => p.name), formulas,
      validations: null, merged: null, definedNames: m.getDefinedNameList().length, tables: null,
      leadingZero: f === 'quotation' ? m.getCellValue(props.findIndex((p) => p.name === 'Lines'), 2, 2) === '00123' : null };
  },
};

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const results = [];
for (const [name, read] of Object.entries(readers)) {
  for (const f of FIXTURES) {
    const g = JSON.parse(readFileSync(new URL(`fixtures/${f}.gold.json`, dir), 'utf8')).structure;
    const t0 = performance.now();
    let got;
    try { got = await read(f); } catch (e) { results.push({ reader: name, fixture: f, error: e.message }); console.log(`${name} ${f}: ERROR ${e.message}`); continue; }
    const ms = +(performance.now() - t0).toFixed(1);
    const checks = Object.fromEntries(KEYS.map((k) => [k, got[k] === null ? null : eq(got[k], g[k])]));
    results.push({ reader: name, fixture: f, ms, got, checks });
    console.log(`${name.padEnd(12)} ${f.padEnd(13)} ${ms}ms ` + KEYS.map((k) => `${k}:${checks[k] === null ? '-' : checks[k] ? 'ok' : `NO(${JSON.stringify(got[k])}≠${JSON.stringify(g[k])})`}`).join(' ') + (got.leadingZero === null ? '' : ` leadingZero:${got.leadingZero}`));
  }
}

// openpyxl through Docker (optional: skipped when Docker is unavailable)
const py = fileURLToPath(new URL('out/openpyxl.json', dir));
if (existsSync(py)) {
  for (const row of JSON.parse(readFileSync(py, 'utf8'))) {
    const g = JSON.parse(readFileSync(new URL(`fixtures/${row.fixture}.gold.json`, dir), 'utf8')).structure;
    const checks = Object.fromEntries(KEYS.map((k) => [k, row.got[k] === null ? null : eq(row.got[k], g[k])]));
    results.push({ reader: 'openpyxl', fixture: row.fixture, ms: row.ms, got: row.got, checks });
    console.log(`${'openpyxl'.padEnd(12)} ${row.fixture.padEnd(13)} ${row.ms}ms ` + KEYS.map((k) => `${k}:${checks[k] === null ? '-' : checks[k] ? 'ok' : `NO(${JSON.stringify(row.got[k])}≠${JSON.stringify(g[k])})`}`).join(' '));
  }
}

mkdirSync(new URL('out/', dir), { recursive: true });
writeFileSync(new URL('out/readers.json', dir), JSON.stringify(results, null, 2) + '\n');
const names = [...new Set(results.map((r) => r.reader))];
const md = ['| Reader | ' + KEYS.join(' | ') + ' |', '| --- |' + KEYS.map(() => ' --- |').join('')];
for (const n of names) {
  const rs = results.filter((r) => r.reader === n && r.checks);
  md.push(`| ${n} | ` + KEYS.map((k) => { const v = rs.map((r) => r.checks[k]); return v.every((x) => x === null) ? 'not exposed' : `${v.filter((x) => x === true).length}/${v.filter((x) => x !== null).length}`; }).join(' | ') + ' |');
}
writeFileSync(new URL('out/readers.md', dir), md.join('\n') + '\n');
console.log('\n' + md.join('\n'));
