/**
 * migrate, step 1: stage the workbook rows a migration plan describes. Every source row ends up accepted or
 * rejected with a reason; nothing is fixed silently. Typed inputs only: computed columns are recomputed by the
 * app and compared by `verify`.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const XLSX: any = require('xlsx');

export type FieldType = 'text' | 'code' | 'decimal' | 'integer' | 'date' | 'bool' | 'phone' | 'email';
export interface FieldSpec {
  column?: string;
  cell?: string;
  type?: FieldType;
  required?: boolean;
  default?: string;
  /** Another table's key: "table.field". A row whose value is not an accepted key there is rejected. */
  ref?: string;
  check?: { gt?: number; gte?: number; lt?: number; lte?: number; in?: string[]; rule?: string };
  /** Add this decimal column to the reconciliation sums (default true; false for rates, percentages…). */
  sum?: boolean;
}
export interface TargetSpec {
  method: 'POST' | 'PUT' | 'PATCH';
  /** May hold {parent.id} for child tables. */
  path: string;
  /** Send all accepted rows in one call under this property (e.g. "items"), else one call per row. */
  batch?: string;
  /** Fields to send (default: all fields of the table). */
  body?: string[];
  /** Property that receives the workbook row reference, so the app keeps it (e.g. "sourceRef"). */
  sourceRefField?: string;
  /** Body shaped as the API wants it: "$field" is replaced by the row value; an object whose placeholders are all empty is dropped from its array. Overrides body. */
  bodyTemplate?: unknown;
  /** Where the created id is in the response (dot path, e.g. "data.id"). */
  id?: string;
  /** Which --token to use. */
  token?: string;
}
export interface TableSpec {
  name: string;
  rows?: { sheet: string; headerRow: number };
  form?: { sheet: string };
  fields: Record<string, FieldSpec>;
  key?: string;
  /**
   * Identity fields (e.g. ["phone", "email"]): a row needs at least one; rows sharing an identity value are the same
   * party. Same identity and same name (accents and case ignored) → duplicate, kept once. Same identity, different
   * name → rejected for a person to review. A name alone never identifies anyone, and never merges two rows.
   */
  identity?: string[];
  /** Field holding the display name used by the identity rules. */
  nameField?: string;
  parent?: { table: string; field: string };
  target?: TargetSpec;
}
export interface ObserveSpec {
  /** Rule target as written in the evidence, e.g. "Lines[Amount]" or "Quote!C10". */
  target: string;
  table: string;
  /** GET path, may hold {id} (this table's row) or {parent.id}. */
  path: string;
  /** For row outputs: dot path to the array of rows in the response, and the property holding the source ref. */
  rows?: string;
  match?: string;
  /** Dot path to the value (inside the matched row when rows is set). */
  value: string;
  token?: string;
}
export interface MigrationPlan {
  schema: 'excel_to_anything_migration_plan@1';
  note?: string;
  tables: TableSpec[];
  observe?: ObserveSpec[];
  /** Approved deviations: the app differs from the workbook on purpose (decision = the answer or rule that decided it). */
  deviations?: Array<{ target: string; cells?: string[]; decision: string }>;
}

export interface StagedRow { ref: string; sheet: string; row: number | null; status: 'accepted' | 'rejected'; reason?: string; rule?: string; duplicateOf?: string; values: Record<string, string> }
export interface StagedTable { name: string; sourceRows: number; accepted: number; rejected: number; balanced: boolean; sums: Record<string, { source: string; accepted: string; rejected: string }>; rows: StagedRow[] }
export interface Staging { schema: 'excel_to_anything_reconciliation@1'; source: { name: string; sha256: string }; balanced: boolean; tables: StagedTable[] }

const dec = (s: string) => { const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s); if (!m) return null; const f = (m[3] ?? '').padEnd(12, '0').slice(0, 12); const v = BigInt(m[2]) * 10n ** 12n + BigInt(f || '0'); return m[1] ? -v : v; };
const fmt = (v: bigint) => { const neg = v < 0n; const a = neg ? -v : v; const s = a.toString().padStart(13, '0'); const int = s.slice(0, -12), frac = s.slice(-12).replace(/0+$/, ''); return `${neg ? '-' : ''}${int}${frac ? `.${frac}` : ''}`; };

/** Vietnamese numbers to E.164 (+84…); other numbers kept with their +country code. */
export function normalizePhone(raw: string): string | null {
  let d = raw.trim().replace(/[\s.()-]/g, '');
  if (/^00/.test(d)) d = `+${d.slice(2)}`;
  if (/^\+\d{8,15}$/.test(d)) return d;
  if (/^84\d{9,10}$/.test(d)) return `+${d}`;
  if (/^0\d{9,10}$/.test(d)) return `+84${d.slice(1)}`;
  if (/^[35789]\d{8}$/.test(d)) return `+84${d}`; // a leading zero lost by Excel
  return null;
}
export const foldName = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();

function coerce(raw: { v: unknown; t?: string; w?: string } | undefined, type: FieldType, date1904: boolean): { ok: true; value: string } | { ok: false; why: string } | null {
  if (!raw || raw.t === 'z' || raw.v === undefined || raw.v === null || String(raw.v).trim() === '') return null;
  const v = raw.v;
  switch (type) {
    case 'decimal': {
      const s = typeof v === 'number' ? String(v) : String(v).trim().replace(/,/g, '');
      if (typeof v === 'number' && !Number.isFinite(v)) return { ok: false, why: 'not a number' };
      const n = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(15)))) : s;
      return /^-?\d+(\.\d+)?$/.test(n) ? { ok: true, value: n } : { ok: false, why: `"${s}" is not a number` };
    }
    case 'integer': {
      const n = typeof v === 'number' ? v : Number(String(v).trim());
      return Number.isInteger(n) ? { ok: true, value: String(n) } : { ok: false, why: `"${v}" is not a whole number` };
    }
    case 'date': {
      if (typeof v === 'number') return { ok: true, value: new Date((date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30)) + Math.round(v) * 86400000).toISOString().slice(0, 10) };
      const s = String(v).trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? { ok: true, value: s } : { ok: false, why: `"${s}" is not a date (YYYY-MM-DD or an Excel date)` };
    }
    case 'bool': return typeof v === 'boolean' ? { ok: true, value: String(v) } : /^(true|false|yes|no|1|0)$/i.test(String(v).trim()) ? { ok: true, value: String(/^(true|yes|1)$/i.test(String(v).trim())) } : { ok: false, why: `"${v}" is not yes / no` };
    case 'code': return { ok: true, value: typeof v === 'number' && raw.w ? raw.w.trim() : String(v).trim() };
    case 'phone': { const p = normalizePhone(typeof v === 'number' ? String(v) : String(v)); return p ? { ok: true, value: p } : { ok: false, why: `"${v}" is not a phone number` }; }
    case 'email': { const e = String(v).trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? { ok: true, value: e } : { ok: false, why: `"${v}" is not an e-mail address` }; }
    default: return { ok: true, value: String(v).trim() };
  }
}

function checkValue(value: string, type: FieldType, c: NonNullable<FieldSpec['check']>): string | null {
  if (c.in && !c.in.includes(value)) return `must be one of ${c.in.join(', ')}`;
  if (type !== 'decimal' && type !== 'integer') return null;
  const n = dec(value)!;
  const cmp = (lim: number) => dec(String(lim))!;
  if (c.gt !== undefined && !(n > cmp(c.gt))) return `must be greater than ${c.gt}`;
  if (c.gte !== undefined && !(n >= cmp(c.gte))) return `must be at least ${c.gte}`;
  if (c.lt !== undefined && !(n < cmp(c.lt))) return `must be less than ${c.lt}`;
  if (c.lte !== undefined && !(n <= cmp(c.lte))) return `must be at most ${c.lte}`;
  return null;
}

export function loadPlan(path: string): MigrationPlan {
  const plan = JSON.parse(readFileSync(path, 'utf8')) as MigrationPlan;
  if (plan.schema !== 'excel_to_anything_migration_plan@1') throw new Error(`${path}: schema must be excel_to_anything_migration_plan@1`);
  const names = new Set<string>();
  for (const t of plan.tables) {
    if (!!t.rows === !!t.form) throw new Error(`table ${t.name}: give exactly one of rows / form`);
    for (const [f, s] of Object.entries(t.fields)) {
      if (t.rows && s.cell) throw new Error(`table ${t.name}.${f}: rows tables map columns, not cells`);
      if (t.form && s.column) throw new Error(`table ${t.name}.${f}: form tables map cells, not columns`);
      if (s.ref && !names.has(s.ref.split('.')[0])) throw new Error(`table ${t.name}.${f}: ref ${s.ref} must point to a table listed before it`);
    }
    if (t.parent && !t.fields[t.parent.field]?.ref?.startsWith(`${t.parent.table}.`)) throw new Error(`table ${t.name}: parent field ${t.parent.field} needs ref ${t.parent.table}.<key>`);
    names.add(t.name);
  }
  return plan;
}

export function stage(file: string, plan: MigrationPlan): Staging {
  const bytes = readFileSync(file);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const wb = XLSX.read(bytes, { type: 'buffer', cellFormula: false, cellNF: true, sheetStubs: true });
  const date1904 = !!wb.Workbook?.WBProps?.date1904;
  const accepted = new Map<string, Set<string>>(); // "table.field" → accepted values
  const tables: StagedTable[] = [];
  for (const t of plan.tables) {
    const sheetName = t.rows?.sheet ?? t.form!.sheet;
    const ws = wb.Sheets[sheetName];
    if (!ws) throw new Error(`table ${t.name}: sheet ${sheetName} not found`);
    const sources: Array<{ ref: string; row: number | null; get: (f: string) => any }> = [];
    if (t.form) {
      sources.push({ ref: `${sheetName}!${Object.values(t.fields).find((f) => f.cell)?.cell ?? 'A1'}`, row: null, get: (f) => (t.fields[f].cell ? ws[t.fields[f].cell!] : undefined) });
    } else {
      const range = XLSX.utils.decode_range(ws['!ref']);
      const header = new Map<string, number>();
      for (let c = range.s.c; c <= range.e.c; c++) { const h = ws[XLSX.utils.encode_cell({ r: t.rows!.headerRow - 1, c })]; if (h && h.v !== undefined) header.set(String(h.v).trim(), c); }
      for (const [f, s] of Object.entries(t.fields)) if (s.column && !header.has(s.column)) throw new Error(`table ${t.name}: column "${s.column}" (${f}) not found in ${sheetName} row ${t.rows!.headerRow}`);
      for (let r = t.rows!.headerRow; r <= range.e.r; r++) {
        const cells = Object.fromEntries(Object.entries(t.fields).filter(([, s]) => s.column).map(([f, s]) => [f, ws[XLSX.utils.encode_cell({ r, c: header.get(s.column!)! })]]));
        if (!Object.values(cells).some((c: any) => c && c.t !== 'z' && c.v !== undefined && String(c.v).trim() !== '')) continue; // blank row
        sources.push({ ref: `${sheetName}!${r + 1}`, row: r + 1, get: (f) => cells[f] });
      }
    }
    const rows: StagedRow[] = [];
    const keys = new Set<string>();
    const identities = new Map<string, { ref: string; name: string; by: string }>();
    for (const src of sources) {
      const values: Record<string, string> = {};
      let reason: string | undefined, rule: string | undefined;
      for (const [f, s] of Object.entries(t.fields)) {
        const type = s.type ?? 'text';
        const got = (s.column || s.cell) ? coerce(src.get(f), type, date1904) : null;
        if (got && !got.ok) { reason ??= `${f}: ${got.why}`; continue; }
        const value = got?.ok ? got.value : s.default;
        if (value === undefined) { if (s.required) reason ??= `${f} is empty`; continue; }
        values[f] = value;
        const bad = s.check ? checkValue(value, type, s.check) : null;
        if (bad) { reason ??= `${f} ${bad}`; rule ??= s.check?.rule; }
        if (s.ref && !accepted.get(s.ref)?.has(value)) { reason ??= `${f} = ${value} is not an accepted ${s.ref}`; }
      }
      if (!reason && t.identity?.length && !t.identity.some((f) => values[f])) reason = `no identity: needs ${t.identity.join(' or ')} (a name is not an identity)`;
      if (!reason && t.identity?.length) {
        const seen = t.identity.map((f) => values[f] && identities.get(`${f}:${values[f]}`)).find(Boolean);
        if (seen) {
          const same = t.nameField && foldName(values[t.nameField] ?? '') === foldName(seen.name);
          rows.push({ ref: src.ref, sheet: sheetName, row: src.row, status: 'rejected', reason: same ? `duplicate of ${seen.ref} (same ${seen.by})` : `needs review: shares ${seen.by} with ${seen.ref} but the name differs`, duplicateOf: seen.ref, values });
          continue;
        }
        for (const f of t.identity) if (values[f]) identities.set(`${f}:${values[f]}`, { ref: src.ref, name: t.nameField ? values[t.nameField] ?? '' : '', by: f });
      }
      if (!reason && t.key) {
        const k = values[t.key];
        if (k !== undefined && keys.has(k)) reason = `duplicate ${t.key} ${k}`;
        else if (k !== undefined) keys.add(k);
      }
      rows.push({ ref: src.ref, sheet: sheetName, row: src.row, status: reason ? 'rejected' : 'accepted', ...(reason ? { reason } : {}), ...(rule ? { rule } : {}), values });
    }
    for (const [f] of Object.entries(t.fields)) accepted.set(`${t.name}.${f}`, new Set(rows.filter((r) => r.status === 'accepted' && r.values[f] !== undefined).map((r) => r.values[f])));
    const sums: StagedTable['sums'] = {};
    for (const [f, s] of Object.entries(t.fields)) {
      if (s.type !== 'decimal' || s.sum === false) continue;
      const add = (st?: StagedRow['status']) => fmt(rows.filter((r) => !st || r.status === st).reduce((a, r) => a + (dec(r.values[f] ?? '') ?? 0n), 0n));
      sums[f] = { source: add(), accepted: add('accepted'), rejected: add('rejected') };
    }
    const acc = rows.filter((r) => r.status === 'accepted').length;
    tables.push({ name: t.name, sourceRows: sources.length, accepted: acc, rejected: rows.length - acc, balanced: acc + (rows.length - acc) === sources.length, sums, rows });
  }
  return { schema: 'excel_to_anything_reconciliation@1', source: { name: file.split(/[\\/]/).pop()!, sha256 }, balanced: tables.every((t) => t.balanced && Object.values(t.sums).every((s) => (dec(s.accepted)! + dec(s.rejected)!) === dec(s.source)!)), tables };
}
