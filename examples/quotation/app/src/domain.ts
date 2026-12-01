/**
 * Quotation business rules recovered from quotation.xlsx (see ../business-doc.md and traceability.json).
 * Pure functions, no database: the parity tests run them against the workbook's own values.
 * Money is exact: decimal strings → BigInt, Excel ROUND semantics (half away from zero), never float.
 */

export type Status = 'draft' | 'sent' | 'won' | 'lost';

/** BR-8 (EV-009): discount between 0 and 0.3. */
export const MAX_DISCOUNT = '0.3';
/** BR-1 (EV-001): valid until = quote date + 15 days (default; the salesperson may change it). */
export const DEFAULT_VALIDITY_DAYS = 15;

/** Workflow read from the Status list validation (EV-008), transitions confirmed by the owner. */
export const TRANSITIONS: Record<Status, Status[]> = { draft: ['sent'], sent: ['won', 'lost'], won: [], lost: [] };

export class RuleError extends Error {
  rule: string;
  constructor(rule: string, message: string) { super(message); this.rule = rule; }
}

const SCALE = 10n ** 12n;
/** Decimal string or number → BigInt scaled by 10^12. */
function toScaled(v: string | number): bigint {
  const s = typeof v === 'number' ? v.toFixed(12) : v.trim();
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) throw new RuleError('INPUT', `not a decimal number: ${v}`);
  const frac = (m[3] ?? '').padEnd(12, '0').slice(0, 12);
  const n = BigInt(m[2]) * SCALE + BigInt(frac || '0');
  return m[1] ? -n : n;
}
/** Round a value scaled by `scale` to `digits` decimals, half away from zero (Excel ROUND). */
function roundScaled(n: bigint, scale: bigint, digits: number): string {
  const unit = scale / 10n ** BigInt(digits);
  const neg = n < 0n;
  const a = neg ? -n : n;
  let q = a / unit;
  if ((a % unit) * 2n >= unit) q += 1n;
  const s = q.toString().padStart(digits + 1, '0');
  const out = digits ? `${s.slice(0, -digits)}.${s.slice(-digits)}` : s;
  return neg && q !== 0n ? `-${out}` : out;
}

/** BR-8: a discount outside 0..0.3 is refused. */
export function checkDiscount(discount: string | number): void {
  const d = toScaled(discount);
  if (d < 0n || d > toScaled(MAX_DISCOUNT)) throw new RuleError('BR-8', `discount ${discount} is outside 0–0.3`);
}

/** BR-7 (EV-007): line amount = ROUND(qty × unit price × (1 − discount), 0). Returns a decimal string. */
export function lineAmount(qty: string | number, unitPrice: string | number, discount: string | number): string {
  checkDiscount(discount);
  const q = toScaled(qty), p = toScaled(unitPrice), d = toScaled(discount);
  if (q <= 0n) throw new RuleError('INPUT', 'quantity must be positive');
  // q·p·(1−d) carries scale^3
  const raw = q * p * (SCALE - d);
  return roundScaled(raw, SCALE * SCALE * SCALE, 0);
}

/** BR-2 (EV-002): quotation total = sum of its line amounts. */
export function quotationTotal(amounts: Array<string | number>): string {
  const sum = amounts.reduce((s: bigint, a) => s + toScaled(a), 0n);
  return roundScaled(sum, SCALE, 0);
}

/** BR-1 (EV-001): valid until = quote date + days (ISO dates, UTC). */
export function validUntil(quoteDate: string, days = DEFAULT_VALIDITY_DAYS): string {
  const d = new Date(`${quoteDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new RuleError('INPUT', `not a date: ${quoteDate}`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** BR-6 (EV-006): the unit price is the item's price; an item without a price is refused (the workbook's IFERROR(…, 0) is not kept). */
export function priceOf(itemCode: string, prices: ReadonlyMap<string, string>): string {
  const p = prices.get(itemCode);
  if (p === undefined || toScaled(p) <= 0n) throw new RuleError('BR-6', `item ${itemCode} has no price in the price list`);
  return p;
}

/** Workflow guard; draft → sent needs at least one line (BR-4 as confirmed: every line already has a price by BR-6). */
export function checkTransition(from: Status, to: Status, lineCount: number): void {
  if (!TRANSITIONS[from].includes(to)) throw new RuleError('WORKFLOW', `a ${from} quotation cannot become ${to}`);
  if (from === 'draft' && to === 'sent' && lineCount < 1) throw new RuleError('BR-4', 'a quotation needs at least one line before it is sent');
}
