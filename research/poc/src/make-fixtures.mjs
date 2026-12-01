// Build the synthetic P0 workbooks and their gold labels.
// Gold values are computed here from the business meaning (plain arithmetic), never by an engine under test.
// ExcelJS writes the files; cached results are what Excel would show, except in stale-cache.xlsx where they
// are poisoned on purpose. All data is invented.
import ExcelJS from 'exceljs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const OUT = new URL('../fixtures/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const serial = (iso) => (Date.UTC(...iso.split('-').map((v, i) => (i === 1 ? +v - 1 : +v))) - Date.UTC(1899, 11, 30)) / 86400000;
const round0 = (x) => Math.round(x);
const F = (formula, result) => ({ formula, result });

async function save(name, wb, gold) {
  const path = new URL(name, OUT);
  await wb.xlsx.writeFile(path);
  gold.sha256 = createHash('sha256').update(readFileSync(path)).digest('hex');
  writeFileSync(new URL(name.replace('.xlsx', '.gold.json'), OUT), JSON.stringify(gold, null, 2) + '\n');
  console.log(`wrote ${name}: ${Object.keys(gold.cells).length} gold cells`);
}

// ---------- 1. quotation: lookups, rounding, SUMIFS, validation, hidden sheet ----------
async function quotation(stale = false) {
  const wb = new ExcelJS.Workbook();
  const quote = wb.addWorksheet('Quote');
  const lines = wb.addWorksheet('Lines');
  const items = wb.addWorksheet('Items');
  items.state = 'hidden';
  const catalog = [['00123', 'Desk', 1500000], ['00456', 'Chair', 450000], ['00789', 'Lamp', 235000]];
  items.addRow(['Item code', 'Name', 'Unit price']);
  catalog.forEach((r) => items.addRow(r));
  const price = Object.fromEntries(catalog.map(([c, , p]) => [c, p]));
  const name = Object.fromEntries(catalog.map(([c, n]) => [c, n]));

  lines.addRow(['Quote no', 'Item code', 'Item name', 'Qty', 'Unit price', 'Amount', 'Discount']);
  const data = [
    ['Q-0001', '00123', 2, 0], ['Q-0001', '00456', 4, 0.1], ['Q-0001', '00789', 3, 0.05],
    ['Q-0002', '00456', 10, 0.15], ['Q-0002', '00999', 1, 0], // 00999 missing: price falls back to 0
    ['Q-0002', '00123', 1, 0.3],
  ];
  const cells = {};
  data.forEach(([q, code, qty, disc], i) => {
    const r = i + 2;
    const p = price[code] ?? 0;
    const amt = round0(qty * p * (1 - disc));
    lines.getCell(`A${r}`).value = q;
    lines.getCell(`B${r}`).value = code; // text, leading zeros kept
    lines.getCell(`C${r}`).value = F(`IFERROR(VLOOKUP(B${r},Items!A:C,2,FALSE),"")`, stale ? 'X' : (name[code] ?? ''));
    lines.getCell(`D${r}`).value = qty;
    lines.getCell(`E${r}`).value = F(`IFERROR(VLOOKUP(B${r},Items!A:C,3,FALSE),0)`, stale ? 1 : p);
    lines.getCell(`F${r}`).value = F(`ROUND(D${r}*E${r}*(1-G${r}),0)`, stale ? 999 : amt);
    lines.getCell(`G${r}`).value = disc;
    cells[`Lines!C${r}`] = name[code] ?? '';
    cells[`Lines!E${r}`] = p;
    cells[`Lines!F${r}`] = amt;
  });
  lines.dataValidations.add('G2:G500', { type: 'decimal', operator: 'between', formulae: [0, 0.3], allowBlank: true });

  const total = (q) => data.filter((d) => d[0] === q).reduce((s, [, code, qty, disc]) => s + round0(qty * (price[code] ?? 0) * (1 - disc)), 0);
  quote.getCell('A1').value = 'QUOTATION';
  quote.mergeCells('A1:D1');
  quote.getCell('A3').value = 'Quote no'; quote.getCell('B3').value = 'Q-0001';
  quote.getCell('A5').value = 'Date'; quote.getCell('B5').value = new Date(Date.UTC(2026, 11, 1));
  quote.getCell('A6').value = 'Valid until'; quote.getCell('B6').value = F('B5+15', stale ? 1 : serial('2026-12-16'));
  quote.getCell('A7').value = 'Status'; quote.getCell('B7').value = 'Draft';
  quote.getCell('B7').dataValidation = { type: 'list', allowBlank: false, formulae: ['"Draft,Sent,Won,Lost"'] };
  const t = total('Q-0001');
  quote.getCell('C10').value = F('SUMIFS(Lines!F:F,Lines!A:A,B3)', stale ? 999 : t);
  quote.getCell('C11').value = F('ROUND(C10*0.08,0)', stale ? 999 : round0(t * 0.08));
  quote.getCell('C12').value = F('C10+C11', stale ? 999 : t + round0(t * 0.08));
  Object.assign(cells, { 'Quote!B6': serial('2026-12-16'), 'Quote!C10': t, 'Quote!C11': round0(t * 0.08), 'Quote!C12': t + round0(t * 0.08) });

  await save(stale ? 'stale-cache.xlsx' : 'quotation.xlsx', wb, {
    fixture: stale ? 'stale-cache' : 'quotation',
    note: stale ? 'Same workbook as quotation.xlsx with every cached formula result poisoned. An evaluator that returns these was not recalculating.' : 'Lookups, rounding, SUMIFS, validation, hidden price list, a missing item code.',
    structure: { sheets: ['Quote', 'Lines', 'Items'], hidden: ['Items'], formulas: 3 * data.length + 4, validations: 2, merged: 1, definedNames: 0, tables: 0 },
    cells,
    flags: { unsupported: [], risks: ['IFERROR hides a missing price (Lines!E6)', 'hard-coded VAT 0.08 (Quote!C11)'] },
  });
}

// ---------- 2. inventory: Excel Table, leading zeros, dates, SUMIFS stock ----------
async function inventory() {
  const wb = new ExcelJS.Workbook();
  const inS = wb.addWorksheet('In'), outS = wb.addWorksheet('Out'), stock = wb.addWorksheet('Stock');
  const ins = [['0001', '2026-11-02', 100], ['0002', '2026-11-03', 40], ['0001', '2026-11-10', 20], ['0003', '2026-11-12', 15]];
  const outs = [['0001', '2026-11-05', 35], ['0002', '2026-11-08', 40], ['0001', '2026-11-20', 50]];
  inS.addTable({ name: 'tblIn', ref: 'A1', headerRow: true, columns: [{ name: 'Item' }, { name: 'Date' }, { name: 'Qty' }],
    rows: ins.map(([c, d, q]) => [c, new Date(d + 'T00:00:00Z'), q]) });
  outS.addRow(['Item', 'Date', 'Qty']);
  outs.forEach(([c, d, q]) => outS.addRow([c, new Date(d + 'T00:00:00Z'), q]));
  stock.addRow(['Item', 'Opening', 'In', 'Out', 'Closing', 'Last movement']);
  const cells = {};
  ['0001', '0002', '0003', '0004'].forEach((code, i) => {
    const r = i + 2;
    const sumIn = ins.filter((x) => x[0] === code).reduce((s, x) => s + x[2], 0);
    const sumOut = outs.filter((x) => x[0] === code).reduce((s, x) => s + x[2], 0);
    const dates = [...ins, ...outs].filter((x) => x[0] === code).map((x) => serial(x[1]));
    const last = dates.length ? Math.max(...dates) : 0;
    stock.getCell(`A${r}`).value = code;
    stock.getCell(`B${r}`).value = 0;
    stock.getCell(`C${r}`).value = F(`SUMIFS(In!C:C,In!A:A,A${r})`, sumIn);
    stock.getCell(`D${r}`).value = F(`SUMIFS(Out!C:C,Out!A:A,A${r})`, sumOut);
    stock.getCell(`E${r}`).value = F(`B${r}+C${r}-D${r}`, sumIn - sumOut);
    stock.getCell(`F${r}`).value = F(`MAX(MAXIFS(In!B:B,In!A:A,A${r}),MAXIFS(Out!B:B,Out!A:A,A${r}))`, last);
    Object.assign(cells, { [`Stock!C${r}`]: sumIn, [`Stock!D${r}`]: sumOut, [`Stock!E${r}`]: sumIn - sumOut, [`Stock!F${r}`]: last });
  });
  stock.getCell('A7').value = 'Items below 10';
  stock.getCell('B7').value = F('COUNTIFS(E2:E5,"<10")', 3);
  cells['Stock!B7'] = 3; // 0002 → 0, 0004 → 0, 0003 → 15, 0001 → 35: two items… computed below
  const closing = ['0001', '0002', '0003', '0004'].map((c) => ins.filter((x) => x[0] === c).reduce((s, x) => s + x[2], 0) - outs.filter((x) => x[0] === c).reduce((s, x) => s + x[2], 0));
  cells['Stock!B7'] = closing.filter((v) => v < 10).length;
  stock.getCell('B7').value = F('COUNTIFS(E2:E5,"<10")', cells['Stock!B7']);
  await save('inventory.xlsx', wb, {
    fixture: 'inventory',
    note: 'Stock = opening + in - out per item code (text with leading zeros), an Excel Table, dates, MAXIFS, COUNTIFS.',
    structure: { sheets: ['In', 'Out', 'Stock'], hidden: [], formulas: 4 * 4 + 1, validations: 0, merged: 0, definedNames: 0, tables: 1 },
    cells,
    flags: { unsupported: [], risks: ['opening balance typed as 0 (Stock!B2:B5)'] },
  });
}

// ---------- 3. messy report: merged title, two-row header, two tables in one sheet, subtotals ----------
async function messy() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Report');
  ws.getCell('A1').value = 'Branch sales and expenses, November 2026';
  ws.mergeCells('A1:F1');
  ws.getCell('A3').value = 'Branch'; ws.mergeCells('A3:A4');
  ws.getCell('B3').value = 'Sales'; ws.mergeCells('B3:C3');
  ws.getCell('B4').value = 'Target'; ws.getCell('C4').value = 'Actual';
  ws.getCell('D3').value = 'Result'; ws.mergeCells('D3:E3');
  ws.getCell('D4').value = '% of target'; ws.getCell('E4').value = 'Grade';
  const sales = [['North', 500, 540], ['South', 400, 380], ['East', 300, 300], ['West', 250, 190]];
  const cells = {};
  sales.forEach(([b, t, a], i) => {
    const r = i + 5;
    ws.getCell(`A${r}`).value = b; ws.getCell(`B${r}`).value = t; ws.getCell(`C${r}`).value = a;
    const pct = Math.round((a / t) * 10000) / 10000;
    const grade = a >= t && a > 0 ? 'A' : a >= 0.9 * t ? 'B' : 'C';
    ws.getCell(`D${r}`).value = F(`ROUND(C${r}/B${r},4)`, pct);
    ws.getCell(`E${r}`).value = F(`IF(AND(C${r}>=B${r},C${r}>0),"A",IF(C${r}>=0.9*B${r},"B","C"))`, grade);
    cells[`Report!D${r}`] = pct; cells[`Report!E${r}`] = grade;
  });
  const tT = sales.reduce((s, x) => s + x[1], 0), tA = sales.reduce((s, x) => s + x[2], 0);
  ws.getCell('A9').value = 'Total';
  ws.getCell('B9').value = F('SUBTOTAL(9,B5:B8)', tT);
  ws.getCell('C9').value = F('SUBTOTAL(9,C5:C8)', tA);
  ws.getCell('D9').value = F('ROUND(C9/B9,4)', Math.round((tA / tT) * 10000) / 10000);
  Object.assign(cells, { 'Report!B9': tT, 'Report!C9': tA, 'Report!D9': Math.round((tA / tT) * 10000) / 10000 });
  // blank row 10, second table
  ws.getCell('A12').value = 'Expenses';
  ws.getCell('A13').value = 'Branch'; ws.getCell('B13').value = 'Category'; ws.getCell('C13').value = 'Amount';
  const exp = [['North', 'Rent', 50], ['North', 'Travel', 12.5], ['South', 'Rent', 40], ['West', 'Travel', 7.25], ['West', 'Rent', 30]];
  exp.forEach((row, i) => ['A', 'B', 'C'].forEach((c, j) => (ws.getCell(`${c}${14 + i}`).value = row[j])));
  ws.getCell('E13').value = 'Branch'; ws.getCell('F13').value = 'Rent'; ws.getCell('G13').value = 'Travel avg'; ws.getCell('H13').value = 'Count';
  ['North', 'South', 'West'].forEach((b, i) => {
    const r = 14 + i;
    const rent = exp.filter((e) => e[0] === b && e[1] === 'Rent').reduce((s, e) => s + e[2], 0);
    const tr = exp.filter((e) => e[0] === b && e[1] === 'Travel');
    const avg = tr.length ? tr.reduce((s, e) => s + e[2], 0) / tr.length : 0;
    const count = exp.filter((e) => e[0] === b).length;
    ws.getCell(`E${r}`).value = b;
    ws.getCell(`F${r}`).value = F(`SUMIFS($C$14:$C$18,$A$14:$A$18,E${r},$B$14:$B$18,"Rent")`, rent);
    ws.getCell(`G${r}`).value = F(`IFERROR(AVERAGEIFS($C$14:$C$18,$A$14:$A$18,E${r},$B$14:$B$18,"Travel"),0)`, avg);
    ws.getCell(`H${r}`).value = F(`COUNTIF($A$14:$A$18,E${r})`, count);
    Object.assign(cells, { [`Report!F${r}`]: rent, [`Report!G${r}`]: avg, [`Report!H${r}`]: count });
  });
  await save('messy-report.xlsx', wb, {
    fixture: 'messy-report',
    note: 'Merged title, two-row header, subtotal row, a blank separator and a second table on the same sheet.',
    structure: { sheets: ['Report'], hidden: [], formulas: 4 * 2 + 3 + 3 * 3, validations: 0, merged: 4, definedNames: 0, tables: 0,
      regions: [{ range: 'A3:E9', headerRows: 2, totalRow: 9 }, { range: 'A13:C18', headerRows: 1 }, { range: 'E13:H16', headerRows: 1, derived: true }] },
    cells,
    flags: { unsupported: [], risks: ['two tables on one sheet', 'subtotal row inside the data block'] },
  });
}

// ---------- 4. hard: names, XLOOKUP, INDEX/MATCH, dates, dynamic refs, circular, external ----------
async function hard() {
  const wb = new ExcelJS.Workbook();
  const p = wb.addWorksheet('Params'), d = wb.addWorksheet('Data'), c = wb.addWorksheet('Calc');
  p.getCell('A1').value = 'TaxRate'; p.getCell('B1').value = 0.1;
  p.getCell('A2').value = 'Fee'; p.getCell('B2').value = 15;
  wb.definedNames.add('Params!$B$1', 'TaxRate');
  d.addRow(['Code', 'Name', 'Price', 'Group']);
  const rows = [['P1', 'Alpha', 120, 'G1'], ['P2', 'Beta', 80.5, 'G2'], ['P3', 'Gamma', 42, 'G1'], ['P4', 'Delta', 300, 'G3']];
  rows.forEach((r) => d.addRow(r));
  const cells = {}, set = (ref, formula, value) => { c.getCell(ref).value = F(formula, value); cells[`Calc!${ref}`] = value; };
  set('A1', 'XLOOKUP("P3",Data!A2:A5,Data!C2:C5)', 42);
  set('A2', 'INDEX(Data!B2:B5,MATCH("P2",Data!A2:A5,0))', 'Beta');
  set('A3', 'ROUND(Data!C3*(1+TaxRate),2)', 88.55);
  set('A4', 'SUMPRODUCT((Data!D2:D5="G1")*Data!C2:C5)', 162);
  set('A5', 'EOMONTH(DATE(2026,2,10),0)', serial('2026-02-28'));
  set('A6', 'ROUNDUP(Data!C3/3,0)', 27);
  set('A7', 'TEXT(DATE(2026,12,1),"yyyy-mm")', '2026-12');
  set('A8', 'IFS(Data!C5>200,"big",Data!C5>100,"mid",TRUE,"small")', 'big');
  set('A9', 'INDIRECT("Data!C"&(1+2))', 80.5);
  set('A10', 'SUM(OFFSET(Data!C2,0,0,2,1))', 200.5);
  set('A11', 'COUNTIFS(Data!D2:D5,"G1",Data!C2:C5,">50")', 1);
  set('A12', 'Params!B2*2+MAX(Data!C2:C5)', 330);
  // circular pair and an external link: no gold value, only a flag
  c.getCell('B1').value = F('B2+1', 0); c.getCell('B2').value = F('B1+1', 0);
  c.getCell('B3').value = F("'[Prices 2025.xlsx]Sheet1'!A1*2", 0);
  await save('hard.xlsx', wb, {
    fixture: 'hard',
    note: 'Defined name, XLOOKUP, INDEX/MATCH, SUMPRODUCT, dates, TEXT, IFS, INDIRECT, OFFSET, a circular pair and an external reference.',
    structure: { sheets: ['Params', 'Data', 'Calc'], hidden: [], formulas: 15, validations: 0, merged: 0, definedNames: 1, tables: 0 },
    cells,
    flags: { unsupported: ['Calc!B1:B2 circular', 'Calc!B3 external reference'], dynamic: ['Calc!A9 INDIRECT', 'Calc!A10 OFFSET'], volatile: ['INDIRECT', 'OFFSET'] },
  });
}

// ---------- 5. large: 20,000 quotation lines for time and memory ----------
async function large(n = 20000) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Lines');
  ws.addRow(['Quote no', 'Qty', 'Unit price', 'Discount', 'Amount']);
  const cells = {};
  let total = 0;
  for (let i = 0; i < n; i++) {
    const r = i + 2, qty = (i % 7) + 1, price = 1000 * ((i % 13) + 1), disc = (i % 4) * 0.05;
    const amt = round0(qty * price * (1 - disc));
    total += amt;
    ws.getCell(`A${r}`).value = `Q-${String(Math.floor(i / 5)).padStart(5, '0')}`;
    ws.getCell(`B${r}`).value = qty; ws.getCell(`C${r}`).value = price; ws.getCell(`D${r}`).value = disc;
    ws.getCell(`E${r}`).value = F(`ROUND(B${r}*C${r}*(1-D${r}),0)`, amt);
    if (i % 997 === 0) cells[`Lines!E${r}`] = amt;
  }
  ws.getCell('G1').value = F(`SUM(E2:E${n + 1})`, total);
  cells['Lines!G1'] = total;
  await save('large.xlsx', wb, {
    fixture: 'large', note: `${n} formula rows plus one total, for load time, recalculation time and memory.`,
    structure: { sheets: ['Lines'], hidden: [], formulas: n + 1, validations: 0, merged: 0, definedNames: 0, tables: 0 },
    cells, flags: { unsupported: [] },
  });
}

await quotation();
await quotation(true);
await inventory();
await messy();
await hard();
await large();
