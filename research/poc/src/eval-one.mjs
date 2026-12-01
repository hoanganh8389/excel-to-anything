// node src/eval-one.mjs <engine> <fixture>: load the workbook, recalculate, print JSON with the gold cells' values.
// One process per run so time and memory are not shared between engines.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const [engine, fixture] = process.argv.slice(2);
const dir = new URL('../fixtures/', import.meta.url);
const path = new URL(`${fixture}.xlsx`, dir);
const gold = JSON.parse(readFileSync(new URL(`${fixture}.gold.json`, dir), 'utf8'));
const extra = ['Calc!B1', 'Calc!B2', 'Calc!B3'].filter(() => fixture === 'hard');
const targets = [...Object.keys(gold.cells), ...extra];
const split = (ref) => { const [s, a] = ref.split('!'); const m = /^([A-Z]+)(\d+)$/.exec(a); return { sheet: s, row: +m[2], col: [...m[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) }; };
const toSerial = (d) => (d.getTime() - Date.UTC(1899, 11, 30)) / 86400000;
const norm = (v) => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return toSerial(v);
  if (typeof v === 'object') {
    if ('error' in v) return `#ERR ${v.error}`;
    if ('type' in v && 'value' in v && typeof v.type === 'string') return /error/i.test(v.type) ? `#ERR ${v.value}` : norm(v.value);
    if ('kind' in v || 'code' in v) return `#ERR ${v.kind ?? v.code}`;
    if ('formula' in v || 'sharedFormula' in v) return v.result === undefined ? '#NOCACHE' : norm(v.result);
    return JSON.stringify(v);
  }
  return v;
};

const rss0 = process.memoryUsage().rss;
const t0 = performance.now();
let tLoad, out = {}, notes = [];

async function exceljsLoad() {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path);
  return wb;
}

if (engine === 'cache') {
  const wb = await exceljsLoad();
  tLoad = performance.now();
  for (const r of targets) { const { sheet, row, col } = split(r); out[r] = norm(wb.getWorksheet(sheet).getCell(row, col).value); }
} else if (engine === 'formualizer' || engine === 'formualizer+inspect') {
  const mod = await import('formualizer');
  await mod.default();
  const wb = mod.Workbook.fromXlsxBytes(new Uint8Array(readFileSync(path)));
  if (engine === 'formualizer+inspect') {
    // The inspect step flags formulas that read another workbook; they are excluded (reported unsupported) before recalculation.
    const XLSX = require('xlsx');
    const book = XLSX.readFile(new URL(path).pathname.replace(/^\/([A-Za-z]:)/, '$1'), { cellFormula: true, sheetStubs: true });
    for (const s of book.SheetNames) for (const [a, c] of Object.entries(book.Sheets[s])) {
      if (a.startsWith('!') || !c.f || !/\[[^\]]+\.xls[xmb]?\]|\[\d+\]/i.test(c.f)) continue;
      const { row, col } = split(`${s}!${a}`);
      wb.setValue(s, row, col, null);
      notes.push(`excluded external reference ${s}!${a}`);
    }
  }
  tLoad = performance.now();
  wb.evaluateAll();
  for (const r of targets) { const { sheet, row, col } = split(r); try { out[r] = norm(wb.sheet(sheet).getValue(row, col)); } catch (e) { out[r] = `#THROW ${e.message}`; } }
  if (fixture === 'quotation') {
    try { const p = wb.precedents({ sheet: 'Quote', row: 10, column: 3 }); notes.push(`precedents(Quote!C10): ${JSON.stringify(p.precedents.map((x) => x.reference)).slice(0, 300)}`); }
    catch (e) { notes.push(`precedents failed: ${e.message}`); }
  }
} else if (engine === 'ironcalc') {
  const { Model } = require('@ironcalc/nodejs');
  const m = Model.fromXlsx(new URL(path).pathname.replace(/^\/([A-Za-z]:)/, '$1'), 'en', 'UTC');
  tLoad = performance.now();
  m.evaluate();
  const idx = Object.fromEntries(m.getWorksheetsProperties().map((p, i) => [p.name, i]));
  for (const r of targets) { const { sheet, row, col } = split(r); try { out[r] = norm(m.getCellValue(idx[sheet], row, col)); } catch (e) { out[r] = `#THROW ${e.message}`; } }
} else if (engine === 'hyperformula' || engine === 'fast-formula-parser') {
  // These engines do not read .xlsx: ExcelJS feeds them values and formula text (the "wrap" path).
  const wb = await exceljsLoad();
  const sheets = {};
  wb.eachSheet((ws) => {
    const grid = [];
    ws.eachRow({ includeEmpty: true }, (row, r) => row.eachCell({ includeEmpty: false }, (cell, c) => {
      (grid[r - 1] ??= [])[c - 1] = cell.formula ? `=${cell.formula}` : cell.value instanceof Date ? toSerial(cell.value) : (typeof cell.value === 'object' && cell.value?.richText ? cell.value.richText.map((t) => t.text).join('') : cell.value);
    }));
    sheets[ws.name] = Array.from({ length: grid.length }, (_, i) => Array.from(grid[i] ?? [], (v) => v ?? null));
  });
  const names = [];
  wb.definedNames.forEach?.((n) => names.push(n));
  const model = wb.definedNames.model ?? [];
  tLoad = performance.now();
  if (engine === 'hyperformula') {
    const { HyperFormula } = await import('hyperformula');
    // HyperFormula adapter: bare TRUE/FALSE need TRUE()/FALSE(); numeric-looking text needs a leading apostrophe.
    const fix = (v) => typeof v === 'string' ? (v.startsWith('=') ? v.replace(/(?<![A-Za-z_."])\b(TRUE|FALSE)\b(?!\s*\()/g, '$1()') : /^\s*[-+]?\d/.test(v) ? `'${v}` : v) : v;
    for (const k of Object.keys(sheets)) sheets[k] = sheets[k].map((row) => row.map(fix));
    const hf = HyperFormula.buildFromSheets(sheets, { licenseKey: 'gpl-v3' });
    for (const n of model) for (const range of n.ranges) hf.addNamedExpression(n.name, `=${range}`);
    for (const r of targets) { const { sheet, row, col } = split(r); out[r] = norm(hf.getCellValue({ sheet: hf.getSheetId(sheet), row: row - 1, col: col - 1 })); }
  } else {
    const FormulaParser = require('fast-formula-parser');
    const memo = new Map(), busy = new Set();
    const nameMap = Object.fromEntries(model.flatMap((n) => n.ranges.map((rg) => [n.name, rg])));
    const raw = (s, r, c) => sheets[s]?.[r - 1]?.[c - 1] ?? null;
    const value = (s, r, c) => {
      const v = raw(s, r, c);
      if (typeof v !== 'string' || !v.startsWith('=')) return v;
      const k = `${s}!${r}!${c}`;
      if (memo.has(k)) return memo.get(k);
      if (busy.has(k)) return { error: 'circular' };
      busy.add(k);
      let res;
      try { res = parser.parse(v.slice(1).replace(/\bTaxRate\b/g, nameMap.TaxRate ?? 'TaxRate'), { sheet: s, row: r, col: c }); } catch (e) { res = { error: e.message?.slice(0, 40) }; }
      busy.delete(k); memo.set(k, res); return res;
    };
    const parser = new FormulaParser({
      onCell: ({ sheet, row, col }) => value(sheet, row, col),
      onRange: ({ sheet, from, to }) => {
        const last = Math.min(to.row, sheets[sheet]?.length ?? 0);
        const out = [];
        for (let r = from.row; r <= last; r++) { const line = []; for (let c = from.col; c <= to.col; c++) line.push(value(sheet, r, c)); out.push(line); }
        return out;
      },
    });
    for (const r of targets) { const { sheet, row, col } = split(r); out[r] = norm(value(sheet, row, col)); }
  }
} else throw new Error(`unknown engine ${engine}`);

const t1 = performance.now();
console.log(JSON.stringify({ engine, fixture, loadMs: +(tLoad - t0).toFixed(1), evalMs: +(t1 - tLoad).toFixed(1), rssMB: +((process.memoryUsage().rss - rss0) / 1048576).toFixed(1), values: out, notes }));
