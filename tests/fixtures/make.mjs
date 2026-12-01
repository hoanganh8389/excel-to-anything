// P1 fixtures written with SheetJS (a third writer after ExcelJS and openpyxl). Synthetic data only.
// The P0 fixtures in research/poc/fixtures are reused as they are.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const here = (f) => new URL(f, import.meta.url);

// 1. Vietnamese headers, codes with leading zeros, 1904 date system, a "Tổng cộng" total row, a list validation-free sheet
{
  const rows = [
    ['Phiếu nhập kho tháng 12/2026'],
    [],
    ['Mã hàng', 'Tên hàng', 'Ngày nhập', 'Số lượng', 'Đơn giá', 'Thành tiền'],
    ['0012', 'Bàn làm việc', 46350, 2, 1500000, null],
    ['0034', 'Ghế xoay', 46351, 4, 450000, null],
    ['0056', 'Đèn bàn', 46352, 3, 235000, null],
    ['Tổng cộng', null, null, null, null, null],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  for (const r of [4, 5, 6]) {
    ws[`A${r}`] = { t: 's', v: rows[r - 1][0] };
    ws[`C${r}`].z = 'dd/mm/yyyy';
    ws[`F${r}`] = { t: 'n', f: `D${r}*E${r}`, v: rows[r - 1][3] * rows[r - 1][4] };
  }
  ws.F7 = { t: 'n', f: 'SUM(F4:F6)', v: 3000000 + 1800000 + 705000 };
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Nhập kho');
  wb.Workbook = { WBProps: { date1904: true } };
  XLSX.writeFile(wb, here('./vietnamese-1904.xlsx').pathname.replace(/^\/([A-Za-z]:)/, '$1'), { bookType: 'xlsx' });
}

// 2. Macro-enabled workbook: an .xlsm with a vbaProject.bin part (empty compound file, never executed)
{
  const ws = XLSX.utils.aoa_to_sheet([['Code', 'Qty'], ['A1', 1]]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  const cfb = XLSX.CFB.utils.cfb_new();
  XLSX.CFB.utils.cfb_add(cfb, '/VBA/dir', new Uint8Array([0, 1, 2, 3]));
  wb.vbaraw = XLSX.CFB.write(cfb, { type: 'buffer' });
  XLSX.writeFile(wb, here('./macro.xlsm').pathname.replace(/^\/([A-Za-z]:)/, '$1'), { bookType: 'xlsm', bookVBA: true });
}

// 3. Truncated workbook (a download cut short)
{
  const full = readFileSync(new URL('../../research/poc/fixtures/quotation.xlsx', import.meta.url));
  writeFileSync(here('./truncated.xlsx'), full.subarray(0, Math.floor(full.length / 2)));
}

// 4. Legacy / password-protected container (OLE compound file header)
{
  const cfb = XLSX.CFB.utils.cfb_new();
  XLSX.CFB.utils.cfb_add(cfb, '/Workbook', new Uint8Array(64));
  writeFileSync(here('./legacy.xls'), XLSX.CFB.write(cfb, { type: 'buffer' }));
}

// 5. A ZIP that is not a spreadsheet
{
  const zip = XLSX.CFB.utils.cfb_new();
  XLSX.CFB.utils.cfb_add(zip, '/hello.txt', new TextEncoder().encode('not a workbook'));
  writeFileSync(here('./not-a-workbook.xlsx'), XLSX.CFB.write(zip, { type: 'buffer', fileType: 'zip' }));
}
console.log('wrote tests/fixtures: vietnamese-1904.xlsx, macro.xlsm, truncated.xlsx, legacy.xls, not-a-workbook.xlsx');

// 6. A user-defined function (add-in / VBA) the engine cannot know, next to normal formulas
{
  const ws = XLSX.utils.aoa_to_sheet([['Code', 'Qty', 'Price', 'Amount', 'Score'], ['P1', 2, 100, null, null], ['P2', 3, 50, null, null]]);
  for (const r of [2, 3]) {
    ws[`D${r}`] = { t: 'n', f: `B${r}*C${r}`, v: ws[`B${r}`].v * ws[`C${r}`].v };
    ws[`E${r}`] = { t: 'n', f: `MYSCORE(D${r})`, v: 1 };
  }
  ws.G1 = { t: 's', v: 'Total' };
  ws.H1 = { t: 'n', f: 'SUM(D2:D3)', v: 999 }; // stale on purpose: the true total is 350
  ws['!ref'] = 'A1:H3'; // SheetJS writes only cells inside !ref
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Orders');
  XLSX.writeFile(wb, here('./udf-stale.xlsx').pathname.replace(/^\/([A-Za-z]:)/, '$1'), { bookType: 'xlsx' });
  console.log('wrote tests/fixtures/udf-stale.xlsx');
}

// 7. A small shop: products, purchases, sales, stock and daily cash in one workbook (P6 routing). Synthetic.
{
  const wb = XLSX.utils.book_new();
  const products = XLSX.utils.aoa_to_sheet([['Product code', 'Name', 'Sale price'], ['0101', 'Rice 5kg', 120000], ['0102', 'Cooking oil 1L', 45000], ['0103', 'Fish sauce', 30000]]);
  const purchases = XLSX.utils.aoa_to_sheet([['Receipt no', 'Date', 'Product code', 'Qty', 'Unit cost'], ['PN-01', 46357, '0101', 20, 100000], ['PN-01', 46357, '0102', 30, 38000], ['PN-02', 46359, '0103', 40, 24000]]);
  const sales = XLSX.utils.aoa_to_sheet([['Invoice no', 'Date', 'Product code', 'Qty', 'Price', 'Amount'], ['HD-01', 46358, '0101', 3, null, null], ['HD-01', 46358, '0102', 2, null, null], ['HD-02', 46359, '0103', 5, null, null], ['HD-03', 46359, '0101', 1, null, null]]);
  const prices = { '0101': 120000, '0102': 45000, '0103': 30000 };
  const rowsS = [['0101', 3], ['0102', 2], ['0103', 5], ['0101', 1]];
  rowsS.forEach(([code, qty], i) => { const r = i + 2; sales[`E${r}`] = { t: 'n', f: `VLOOKUP(C${r},Products!A:C,3,FALSE)`, v: prices[code] }; sales[`F${r}`] = { t: 'n', f: `ROUND(D${r}*E${r},0)`, v: qty * prices[code] }; });
  for (const ws of [purchases, sales]) for (let r = 2; r <= 5; r++) if (ws[`B${r}`]) ws[`B${r}`].z = 'dd/mm/yyyy';
  const stock = XLSX.utils.aoa_to_sheet([['Product code', 'In', 'Out', 'On hand'], ['0101'], ['0102'], ['0103']]);
  const qin = { '0101': 20, '0102': 30, '0103': 40 }, qout = { '0101': 4, '0102': 2, '0103': 5 };
  ['0101', '0102', '0103'].forEach((code, i) => { const r = i + 2; stock[`B${r}`] = { t: 'n', f: `SUMIFS(Purchases!D:D,Purchases!C:C,A${r})`, v: qin[code] }; stock[`C${r}`] = { t: 'n', f: `SUMIFS(Sales!D:D,Sales!C:C,A${r})`, v: qout[code] }; stock[`D${r}`] = { t: 'n', f: `B${r}-C${r}`, v: qin[code] - qout[code] }; });
  stock['!ref'] = 'A1:D4';
  const cash = XLSX.utils.aoa_to_sheet([['Date', 'Cash received'], [46358, null], [46359, null]]);
  cash.B2 = { t: 'n', f: 'SUMIFS(Sales!F:F,Sales!B:B,A2)', v: 450000 }; cash.B3 = { t: 'n', f: 'SUMIFS(Sales!F:F,Sales!B:B,A3)', v: 270000 };
  cash.A2.z = 'dd/mm/yyyy'; cash.A3.z = 'dd/mm/yyyy';
  for (const [n, ws] of [['Products', products], ['Purchases', purchases], ['Sales', sales], ['Stock', stock], ['Cash', cash]]) XLSX.utils.book_append_sheet(wb, ws, n);
  XLSX.writeFile(wb, here('./shop.xlsx').pathname.replace(/^\/([A-Za-z]:)/, '$1'), { bookType: 'xlsx' });
  console.log('wrote tests/fixtures/shop.xlsx');
}

// 8. A CRM list: contacts with duplicates and missing identities, deals with a weighted value, interactions (P6c). Synthetic.
{
  const wb = XLSX.utils.book_new();
  const contacts = XLSX.utils.aoa_to_sheet([
    ['Name', 'Phone', 'Email', 'Company', 'Source', 'Status'],
    ['Nguyễn Văn An', '0912 000 001', 'an@demo.example', 'Demo A Co.', 'Facebook', 'Lead'],
    ['Nguyen Van An', '+84912000001', '', '', 'Zalo', 'Customer'],
    ['Trần Thị Bình', '0987654321', 'binh@demo.example', 'Demo B Co.', 'Web', 'Customer'],
    ['Trần Thị Bình', '0911111111', '', '', 'Facebook', 'Lead'],
    ['Lê Minh', '', '', 'Demo C Co.', 'Event', 'Lead'],
    ['Phạm Hoa', '0987654321', 'hoa@demo.example', '', 'Web', 'Lead'],
    ['Bad Phone', '12345', '', '', 'Web', 'Lead'],
  ]);
  const deals = XLSX.utils.aoa_to_sheet([['Deal', 'Phone', 'Value', 'Probability', 'Weighted'], ['D-01', '0912000001', 50000000, 0.5, null], ['D-02', '0987654321', 20000000, 0.25, null], ['D-03', '0911111111', 8000000, 0.1, null]]);
  [[50000000, 0.5], [20000000, 0.25], [8000000, 0.1]].forEach(([v, p], i) => { deals[`E${i + 2}`] = { t: 'n', f: `ROUND(C${i + 2}*D${i + 2},0)`, v: Math.round(v * p) }; });
  deals.G1 = { t: 's', v: 'Pipeline' }; deals.H1 = { t: 'n', f: 'SUM(E2:E4)', v: 25000000 + 5000000 + 800000 }; deals['!ref'] = 'A1:H4';
  const touches = XLSX.utils.aoa_to_sheet([['Date', 'Phone', 'Channel', 'Note'], [46357, '0912000001', 'Zalo', 'asked for a quote'], [46358, '0987654321', 'Phone', 'follow-up'], [46359, '', 'Email', 'newsletter reply']]);
  for (const r of [2, 3, 4]) touches[`A${r}`].z = 'dd/mm/yyyy';
  for (const [n, ws] of [['Contacts', contacts], ['Deals', deals], ['Interactions', touches]]) XLSX.utils.book_append_sheet(wb, ws, n);
  XLSX.writeFile(wb, here('./crm.xlsx').pathname.replace(/^\/([A-Za-z]:)/, '$1'), { bookType: 'xlsx' });
  console.log('wrote tests/fixtures/crm.xlsx');
}
