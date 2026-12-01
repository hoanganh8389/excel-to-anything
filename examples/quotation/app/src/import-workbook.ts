/**
 * Bring quotation.xlsx into the app through its API (never SQL into the tables), following migration-plan.json.
 * Dry-run by default: prints the plan and the reconciliation, sends nothing. --apply sends it with one
 * Idempotency-Key per workbook row, so a rerun replays instead of duplicating.
 *
 *   node src/import-workbook.ts <file.xlsx> --api http://127.0.0.1:4100 --manager-token … --sales-token … [--apply] [--out DIR]
 */
import { readFileSync, writeFileSync, mkdirSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { lineAmount, priceOf, quotationTotal, RuleError } from './domain.ts';

const require = createRequire(import.meta.url);
const XLSX: any = require('xlsx');

type Row = Record<string, unknown> & { _ref: string };
export interface Rejected { ref: string; reason: string }
export interface ImportPlan {
  source: { name: string; sha256: string };
  priceItems: { accepted: Array<{ ref: string; itemCode: string; name: string; unitPrice: string }>; rejected: Rejected[] };
  quotations: { accepted: Array<{ ref: string; number: string; customer: string; quoteDate: string; status: string }>; rejected: Rejected[] };
  lines: { accepted: Array<{ ref: string; quoteNo: string; itemCode: string; qty: string; discount: string; amount: string }>; rejected: Rejected[] };
  reconciliation: Array<{ table: string; sourceRows: number; accepted: number; rejected: number; balanced: boolean }>;
  parity: Array<{ what: string; workbook: string; app: string; equal: boolean }>;
  warnings: string[];
}

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());
const num = (v: unknown) => (typeof v === 'number' ? String(v) : str(v));
const serialToIso = (n: number) => new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000).toISOString().slice(0, 10);

function table(ws: any, sheet: string, headerRow: number, columns: Record<string, string>): Row[] {
  const range = XLSX.utils.decode_range(ws['!ref']);
  const header: Record<string, number> = {};
  for (let c = range.s.c; c <= range.e.c; c++) { const h = ws[XLSX.utils.encode_cell({ r: headerRow - 1, c })]; if (h) header[str(h.v)] = c; }
  for (const [field, name] of Object.entries(columns)) if (header[name] === undefined) throw new Error(`${sheet}: column "${name}" (${field}) not found`);
  const rows: Row[] = [];
  for (let r = headerRow; r <= range.e.r; r++) {
    const row: Row = { _ref: `${sheet}!${r + 1}` };
    let any = false;
    for (const [field, name] of Object.entries(columns)) { const cell = ws[XLSX.utils.encode_cell({ r, c: header[name] })]; row[field] = cell?.v; if (cell && cell.t !== 'z') any = true; }
    if (any) rows.push(row);
  }
  return rows;
}

export function planImport(file: string, planFile = fileURLToPath(new URL('../migration-plan.json', import.meta.url))): ImportPlan {
  const bytes = readFileSync(file);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const mp = JSON.parse(readFileSync(planFile, 'utf8'));
  const wb = XLSX.read(bytes, { type: 'buffer', cellFormula: false, sheetStubs: true });
  const warnings: string[] = [];
  const sheet = (n: string) => { const ws = wb.Sheets[n]; if (!ws) throw new Error(`sheet ${n} not found`); return ws; };

  // price list
  const pi = { accepted: [] as ImportPlan['priceItems']['accepted'], rejected: [] as Rejected[] };
  const priceRows = table(sheet(mp.priceItems.sheet), mp.priceItems.sheet, mp.priceItems.headerRow, mp.priceItems.columns);
  const seen = new Set<string>();
  for (const r of priceRows) {
    const itemCode = str(r.itemCode), name = str(r.name), unitPrice = num(r.unitPrice);
    if (!itemCode || !name) pi.rejected.push({ ref: r._ref, reason: 'missing item code or name' });
    else if (seen.has(itemCode)) pi.rejected.push({ ref: r._ref, reason: `duplicate item code ${itemCode}` });
    else if (!/^\d+(\.\d+)?$/.test(unitPrice) || Number(unitPrice) <= 0) pi.rejected.push({ ref: r._ref, reason: `item ${itemCode} has no valid price (BR-6)` });
    else { seen.add(itemCode); pi.accepted.push({ ref: r._ref, itemCode, name, unitPrice }); }
  }
  const prices = new Map(pi.accepted.map((p) => [p.itemCode, p.unitPrice]));

  // quotation headers: one form per workbook
  const qs = { accepted: [] as ImportPlan['quotations']['accepted'], rejected: [] as Rejected[] };
  const form = sheet(mp.quotations.form.sheet);
  const cell = (a: string) => form[a]?.v;
  const qDate = cell(mp.quotations.form.cells.quoteDate);
  const header = {
    ref: `${mp.quotations.form.sheet}!${mp.quotations.form.cells.number}`,
    number: str(cell(mp.quotations.form.cells.number)),
    customer: mp.quotations.form.cells.customer ? str(cell(mp.quotations.form.cells.customer)) : mp.quotations.defaults.customer,
    quoteDate: typeof qDate === 'number' ? serialToIso(qDate) : str(qDate),
    status: str(cell(mp.quotations.form.cells.status)).toLowerCase() || 'draft',
  };
  if (!mp.quotations.form.cells.customer) warnings.push(`customer is not in the workbook: "${mp.quotations.defaults.customer}" is used (question for the user)`);
  if (header.number && /^\d{4}-\d{2}-\d{2}$/.test(header.quoteDate)) qs.accepted.push(header);
  else qs.rejected.push({ ref: header.ref, reason: 'quotation header incomplete (number or date)' });
  const headers = new Set(qs.accepted.map((q) => q.number));

  // lines
  const ls = { accepted: [] as ImportPlan['lines']['accepted'], rejected: [] as Rejected[] };
  const lineRows = table(sheet(mp.lines.sheet), mp.lines.sheet, mp.lines.headerRow, { ...mp.lines.columns, ...mp.lines.parity });
  const orphan = new Set<string>();
  for (const r of lineRows) {
    const quoteNo = str(r.quoteNo), itemCode = str(r.itemCode), qty = num(r.qty), discount = num(r.discount) || '0';
    if (!headers.has(quoteNo)) { ls.rejected.push({ ref: r._ref, reason: `quotation ${quoteNo} has no header in the workbook` }); orphan.add(quoteNo); continue; }
    try {
      const price = priceOf(itemCode, prices);
      const amount = lineAmount(qty, price, discount);
      ls.accepted.push({ ref: r._ref, quoteNo, itemCode, qty, discount, amount });
    } catch (e) { ls.rejected.push({ ref: r._ref, reason: e instanceof RuleError ? `${e.rule}: ${e.message}` : String(e) }); }
  }
  for (const q of orphan) warnings.push(`lines of ${q} are kept out: the workbook holds only one quotation header (sheet Quote)`);

  // parity: app rules on the accepted rows vs the workbook's own values
  const parity: ImportPlan['parity'] = [];
  for (const l of ls.accepted) {
    const r = lineRows.find((x) => x._ref === l.ref)!;
    parity.push({ what: `${l.ref} Amount`, workbook: num(r.amount), app: l.amount, equal: Number(num(r.amount)) === Number(l.amount) });
  }
  for (const q of qs.accepted) {
    const total = quotationTotal(ls.accepted.filter((l) => l.quoteNo === q.number).map((l) => l.amount));
    const wbTotal = num(sheet(mp.parity.total.sheet)[mp.parity.total.cell]?.v);
    parity.push({ what: `${q.number} total (${mp.parity.total.sheet}!${mp.parity.total.cell})`, workbook: wbTotal, app: total, equal: Number(wbTotal) === Number(total) });
  }

  const rec = (t: string, src: number, a: number, r: number) => ({ table: t, sourceRows: src, accepted: a, rejected: r, balanced: a + r === src });
  return {
    source: { name: file.split(/[\\/]/).pop()!, sha256 },
    priceItems: pi, quotations: qs, lines: ls,
    reconciliation: [rec('price items', priceRows.length, pi.accepted.length, pi.rejected.length), rec('quotations', 1, qs.accepted.length, qs.rejected.length), rec('lines', lineRows.length, ls.accepted.length, ls.rejected.length)],
    parity, warnings,
  };
}

async function call(api: string, token: string, method: string, path: string, body: unknown, key?: string) {
  const res = await fetch(`${api}${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...(key ? { 'idempotency-key': key } : {}) }, body: JSON.stringify(body) });
  const j = await res.json() as { ok: boolean; data?: any; error?: { code: string; message: string }; meta?: { idempotency?: string } };
  if (!j.ok) throw new Error(`${method} ${path}: ${j.error?.code} ${j.error?.message}`);
  return j;
}

export async function applyImport(plan: ImportPlan, api: string, tokens: { manager: string; sales: string }) {
  const k = (ref: string) => `xlsx-${plan.source.sha256.slice(0, 12)}-${ref.replace(/[^A-Za-z0-9]/g, '-')}`;
  let replayed = 0, sent = 0;
  const count = (j: { meta?: { idempotency?: string } }) => { sent++; if (j.meta?.idempotency === 'replayed') replayed++; };
  if (plan.priceItems.accepted.length) count(await call(api, tokens.manager, 'POST', '/api/v1/quotation/price-items', { items: plan.priceItems.accepted.map(({ itemCode, name, unitPrice }) => ({ itemCode, name, unitPrice })) }, k('Items')));
  for (const q of plan.quotations.accepted) {
    const created = await call(api, tokens.sales, 'POST', '/api/v1/quotation/quotations', { number: q.number, customer: q.customer, quoteDate: q.quoteDate }, k(q.ref));
    count(created);
    const id = created.data.id;
    for (const l of plan.lines.accepted.filter((x) => x.quoteNo === q.number)) {
      count(await call(api, tokens.sales, 'POST', `/api/v1/quotation/quotations/${id}/lines`, { itemCode: l.itemCode, qty: l.qty, discount: l.discount, sourceRef: `${plan.source.sha256.slice(0, 12)}:${l.ref}` }, k(l.ref)));
    }
    const path = { sent: 'send', won: 'win', lost: 'lose' }[q.status as 'sent' | 'won' | 'lost'];
    if (path) { if (q.status !== 'sent') await call(api, tokens.sales, 'POST', `/api/v1/quotation/quotations/${id}/send`, {}); count(await call(api, tokens.sales, 'POST', `/api/v1/quotation/quotations/${id}/${path}`, {})); }
  }
  return { sent, replayed };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  const args = process.argv.slice(2);
  const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const file = args[0];
  if (!file) { console.error('usage: import-workbook.ts <file.xlsx> [--apply --api URL --manager-token T --sales-token T] [--out DIR]'); process.exit(2); }
  const plan = planImport(file);
  console.log(`${plan.source.name}  sha256 ${plan.source.sha256.slice(0, 16)}…`);
  for (const r of plan.reconciliation) console.log(`  ${r.table.padEnd(12)} source ${r.sourceRows}  accepted ${r.accepted}  rejected ${r.rejected}  ${r.balanced ? 'balanced' : 'NOT BALANCED'}`);
  for (const x of [...plan.priceItems.rejected, ...plan.quotations.rejected, ...plan.lines.rejected]) console.log(`  rejected ${x.ref}: ${x.reason}`);
  for (const p of plan.parity) console.log(`  parity ${p.what}: workbook ${p.workbook} app ${p.app} ${p.equal ? 'equal' : 'DIFFERENT'}`);
  for (const w of plan.warnings) console.log(`  warning: ${w}`);
  const out = opt('--out');
  if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'reconciliation.json'), JSON.stringify({ schema: 'excel_to_anything_reconciliation@0', ...plan }, null, 2) + '\n'); console.log(`wrote ${join(out, 'reconciliation.json')}`); }
  if (!args.includes('--apply')) { console.log('dry-run: nothing sent (add --apply)'); process.exit(plan.reconciliation.every((r) => r.balanced) && plan.parity.every((p) => p.equal) ? 0 : 1); }
  const r = await applyImport(plan, opt('--api') ?? 'http://127.0.0.1:4100', { manager: opt('--manager-token')!, sales: opt('--sales-token')! });
  console.log(`applied: ${r.sent} call(s), ${r.replayed} replayed (already imported)`);
}
