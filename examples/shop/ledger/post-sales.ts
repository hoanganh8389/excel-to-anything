/**
 * Shop Accounting → open-ketoan: the sales of shop.xlsx as `sale` documents through the ledger intake
 * (bizcity_ledger_intake@1). The app tells what happened; open-ketoan's Kernel decides the entries.
 * No account number, tax rate or cost price is written here.
 *
 *   node examples/shop/ledger/post-sales.ts tests/fixtures/shop.xlsx --server URL --key API_KEY [--submit] [--post-as-accountant]
 *
 * Steps: stage the workbook (excel-to-anything) → products to the ledger's item master (its owner) →
 * one document per invoice → dry-run → submit with Idempotency-Key <docKey>@v<version> → (the accountant
 * posts at ACC14; --post-as-accountant does it for a demo tenant) → reconcile cash per day with the workbook.
 */
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPlan, stage } from '../../../src/migration/stage.ts';
import type { Staging } from '../../../src/migration/stage.ts';
import { lineAmount, quotationTotal } from '../../quotation/app/src/domain.ts';

export interface Decisions { source: string; branchCode: string; taxCode: string; unit: string; paymentMethod: string }
export interface SaleDocument {
  docType: 'sale'; docKey: string; version: number; branchCode: string; docNo: string; docDate: string; sourceSystem: string;
  lines: Array<{ lineKey: string; sku: string; name: string; unit: string; qty: number; unitPrice: number; amountBeforeTax: number; taxCode: string; taxAmount: number }>;
  payments: Array<{ methodCode: string; amount: number }>;
  totals: { beforeTax: number; tax: number; total: number };
}

const here = (f: string) => fileURLToPath(new URL(f, import.meta.url));
export const loadDecisions = (): Decisions => JSON.parse(readFileSync(here('./decisions.json'), 'utf8'));

export function documentsFrom(st: Staging, d: Decisions): { documents: SaleDocument[]; problems: string[] } {
  const products = new Map(st.tables.find((t) => t.name === 'products')!.rows.filter((r) => r.status === 'accepted').map((r) => [r.values.code, r.values]));
  const sales = st.tables.find((t) => t.name === 'sales')!.rows;
  const problems = sales.filter((r) => r.status === 'rejected').map((r) => `${r.ref}: ${r.reason}`);
  const byInvoice = new Map<string, typeof sales>();
  for (const r of sales.filter((x) => x.status === 'accepted')) byInvoice.set(r.values.invoiceNo, [...(byInvoice.get(r.values.invoiceNo) ?? []), r]);
  const documents: SaleDocument[] = [];
  for (const [invoiceNo, rows] of byInvoice) {
    const dates = new Set(rows.map((r) => r.values.date));
    if (dates.size > 1) { problems.push(`${invoiceNo}: lines on different dates (${[...dates].join(', ')})`); continue; }
    const lines = rows.map((r) => {
      const p = products.get(r.values.code)!;
      const amount = Number(lineAmount(r.values.qty, p.price, '0')); // BR Sales[Amount] = ROUND(Qty × Price, 0), exact decimals
      return { lineKey: String(r.row), sku: r.values.code, name: p.name, unit: d.unit, qty: Number(r.values.qty), unitPrice: Number(p.price), amountBeforeTax: amount, taxCode: d.taxCode, taxAmount: 0 };
    });
    const total = Number(quotationTotal(lines.map((l) => String(l.amountBeforeTax))));
    documents.push({
      docType: 'sale', docKey: `${d.source}:${d.branchCode}:sale:${invoiceNo}`, version: 1, branchCode: d.branchCode, docNo: invoiceNo, docDate: [...dates][0], sourceSystem: d.source,
      lines, payments: [{ methodCode: d.paymentMethod, amount: total }], totals: { beforeTax: total, tax: 0, total },
    });
  }
  return { documents, problems };
}

export class Ledger {
  server: string; key: string; fetchFn: typeof fetch;
  constructor(server: string, key: string, fetchFn: typeof fetch = fetch) { this.server = server; this.key = key; this.fetchFn = fetchFn; }
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = await this.fetchFn(`${this.server.replace(/\/$/, '')}${path}`, { method, headers: { 'x-api-key': this.key, 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const json: any = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok && json?.ok !== false, json };
  }
  products(d: Decisions, st: Staging) {
    const rows = st.tables.find((t) => t.name === 'products')!.rows.filter((r) => r.status === 'accepted');
    return this.call('PUT', '/api/v1/products', { source: d.source, products: rows.map((r) => ({ sku: r.values.code, name: r.values.name, unit: d.unit })) });
  }
  dryRun(doc: SaleDocument) { return this.call('POST', '/api/v1/documents/submit?dryRun=1', { document: doc }); }
  /** Same Idempotency-Key for the same docKey + version: a retry replays the first answer. */
  submit(doc: SaleDocument) { return this.call('POST', '/api/v1/documents/submit', { document: doc }, { 'idempotency-key': `${doc.docKey}@v${doc.version}` }); }
  /** Send again without a key: the intake answers with the stored state (unchanged + entries once posted). */
  resend(doc: SaleDocument) { return this.call('POST', '/api/v1/documents/submit', { document: doc }); }
  async find(docKey: string) { const r = await this.call('GET', `/api/v1/documents?docKey=${encodeURIComponent(docKey)}`); return (r.json?.data ?? []).filter((x: any) => x.docKey === docKey); }
  /** The accountant's step at ACC14 (Định khoản tự động). A demo tenant only: in a real shop the accountant does it. */
  postAsAccountant(ids: string[]) { return this.call('POST', '/api/v1/documents/post', { ids }); }
}

/** Cash per day: the workbook's Cash sheet (Cash received = SUMIFS of sales by date) against the posted documents. */
export function cashParity(st: Staging, docs: SaleDocument[], postedKeys: Set<string>, workbookCash: Map<string, number>) {
  const byDay = new Map<string, number>();
  for (const d of docs) if (postedKeys.has(d.docKey)) byDay.set(d.docDate, (byDay.get(d.docDate) ?? 0) + d.totals.total);
  const days = [...new Set([...workbookCash.keys(), ...byDay.keys()])].sort();
  return days.map((day) => ({ day, workbook: workbookCash.get(day) ?? 0, ledger: byDay.get(day) ?? 0, equal: (workbookCash.get(day) ?? 0) === (byDay.get(day) ?? 0) }));
}

export function workbookCash(file: string): Map<string, number> {
  const st = stage(file, { schema: 'excel_to_anything_migration_plan@1', tables: [{ name: 'cash', rows: { sheet: 'Cash', headerRow: 1 }, fields: { date: { column: 'Date', type: 'date', required: true }, received: { column: 'Cash received', type: 'decimal', required: true } } }] });
  return new Map(st.tables[0].rows.filter((r) => r.status === 'accepted').map((r) => [r.values.date, Number(r.values.received)]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  const args = process.argv.slice(2);
  const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const file = args[0], server = opt('--server'), key = opt('--key') ?? process.env.BIZCITY_API_KEY;
  if (!file || !server || !key) { console.error('usage: post-sales.ts <shop.xlsx> --server URL --key API_KEY [--submit] [--post-as-accountant]'); process.exit(2); }
  const d = loadDecisions();
  const st = stage(file, loadPlan(here('./migration-plan.json')));
  const { documents, problems } = documentsFrom(st, d);
  console.log(`${st.source.name}: ${documents.length} sale document(s) from ${st.tables[1].accepted} line(s); reconciliation ${st.balanced ? 'balanced' : 'NOT balanced'}`);
  for (const p of problems) console.log(`  problem: ${p}`);
  const ledger = new Ledger(server, key);
  const pr = await ledger.products(d, st);
  console.log(`  products → item master: ${pr.ok ? pr.json.data.count : `FAILED ${pr.json?.error?.code}`}`);
  for (const doc of documents) {
    const dry = await ledger.dryRun(doc);
    console.log(`  ${doc.docKey} total ${doc.totals.total}: dry-run ${dry.ok ? dry.json.data.status : `REFUSED ${dry.json?.error?.code} ${dry.json?.error?.message}`}`);
  }
  if (!args.includes('--submit')) { console.log('dry-run only (add --submit)'); process.exit(problems.length ? 1 : 0); }
  for (const doc of documents) { const r = await ledger.submit(doc); console.log(`  submit ${doc.docKey}: ${r.ok ? r.json.data.status : `FAILED ${r.json?.error?.code}`}`); }
  if (args.includes('--post-as-accountant')) {
    const ids = (await Promise.all(documents.map((x) => ledger.find(x.docKey)))).flat().filter((x: any) => x.status === 'pending').map((x: any) => String(x.id));
    if (ids.length) { const r = await ledger.postAsAccountant(ids); console.log(`  accountant (ACC14): posted ${r.json?.data?.posted ?? 0}, errors ${JSON.stringify(r.json?.data?.errors ?? [])}`); }
  }
  const posted = new Set((await Promise.all(documents.map((x) => ledger.find(x.docKey)))).flat().filter((x: any) => x.status === 'posted').map((x: any) => x.docKey));
  for (const c of cashParity(st, documents, posted, workbookCash(file))) console.log(`  cash ${c.day}: workbook ${c.workbook}, ledger ${c.ledger} ${c.equal ? 'equal' : 'DIFFERENT'}`);
}
