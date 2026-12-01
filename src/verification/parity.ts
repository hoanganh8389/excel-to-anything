/**
 * verify: the app against the workbook. Oracle = the workbook recalculated by the engine (not the cached
 * values). Scope = the rules of the confirmed business document (traceability.json). Every output cell of an
 * in-scope rule is counted: passed, failed, excluded (its source row was rejected at migration, with the
 * reason) or unchecked (no way to read it from the app). Money compares exactly; other numbers within 1e-9.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { analyze } from '../inspect.ts';
import { recalculate } from '../formulas/engine.ts';
import type { EvidenceFile, Evidence } from '../evidence/extract.ts';
import type { MigrationPlan, Staging, ObserveSpec } from '../migration/stage.ts';
import type { ApplyLog } from '../migration/apply.ts';
import { dig } from '../migration/apply.ts';

export type ParityStatus = 'VERIFIED' | 'PARTIAL' | 'BLOCKED';
export interface TargetResult {
  ev: string; target: string; rule: string[]; critical: boolean;
  cells: number; passed: number; failed: number; excluded: number; unchecked: number; deviations: number;
  approved: Array<{ cell: string; expected: unknown; observed: unknown; decision: string }>;
  failures: Array<{ cell: string; expected: unknown; observed: unknown }>;
  excludedReasons: Record<string, number>;
  uncheckedReason?: string;
}
export interface ParityReport {
  schema: 'excel_to_anything_parity_report@1';
  source: { name: string; sha256: string };
  status: ParityStatus;
  reasons: string[];
  summary: { inScope: number; checked: number; passed: number; failed: number; deviations: number; excluded: number; unchecked: number };
  comparison: string;
  oracle: string;
  targets: TargetResult[];
  notInScope: string[];
}

const MONEY = /amount|price|total|tax|vat|fee|cost|discount|salary|pay|tiền|giá|thuế|phí|chiết khấu|lương|tổng|cộng/i;
const colNum = (s: string) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const colName = (n: number): string => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
function cellsOf(ranges: string): Array<{ row: number; col: number; addr: string }> {
  const out: Array<{ row: number; col: number; addr: string }> = [];
  for (const r of ranges.split(',')) {
    const [a, b] = r.split(':');
    const p = (x: string) => { const m = /^([A-Z]+)(\d+)$/.exec(x)!; return { c: colNum(m[1]), r: +m[2] }; };
    const s = p(a), e = p(b ?? a);
    for (let row = s.r; row <= e.r; row++) for (let col = s.c; col <= e.c; col++) out.push({ row, col, addr: `${colName(col)}${row}` });
  }
  return out;
}
const DEC = /^-?\d+(\.\d+)?$/;
function decEq(a: string, b: string): boolean {
  const scale = (s: string) => { const [i, f = ''] = s.replace(/^-/, '').split('.'); const v = BigInt(i) * 10n ** 12n + BigInt((f.padEnd(12, '0').slice(0, 12)) || '0'); return s.startsWith('-') ? -v : v; };
  return scale(a) === scale(b);
}
function same(expected: unknown, observed: unknown, money: boolean, date1904: boolean): boolean {
  if (expected === null || expected === undefined || expected === '') return observed === null || observed === undefined || observed === '';
  if (typeof expected === 'number' && typeof observed === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(observed)) {
    const iso = new Date((date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30)) + Math.round(expected) * 86400000).toISOString().slice(0, 10);
    return iso === observed;
  }
  const e = typeof expected === 'number' ? String(Number(expected.toPrecision(15))) : String(expected);
  const o = typeof observed === 'number' ? String(Number(observed.toPrecision(15))) : String(observed ?? '');
  if (DEC.test(e) && DEC.test(o)) return money ? decEq(e, o) : Math.abs(Number(e) - Number(o)) <= 1e-9 * Math.max(1, Math.abs(Number(e)));
  return e === o;
}

export interface VerifyOptions { source: string; plan: MigrationPlan; api: string; tokens: Record<string, string>; fetchFn?: typeof fetch }

export async function verify(runDir: string, o: VerifyOptions): Promise<ParityReport> {
  const read = <T>(f: string): T => JSON.parse(readFileSync(join(runDir, f), 'utf8'));
  const reasons: string[] = [];
  const evidence = read<EvidenceFile>('excel-evidence.json');
  const trace = read<{ links: Array<{ id: string; kind: string; evidence: string[] }> }>('traceability.json');
  const staging = existsSync(join(runDir, 'migration/reconciliation.json')) ? read<Staging>('migration/reconciliation.json') : null;
  const applyLog = existsSync(join(runDir, 'migration/apply-log.json')) ? read<ApplyLog>('migration/apply-log.json') : null;
  if (!staging) reasons.push('no migration/reconciliation.json: run migrate first');
  else if (!staging.balanced) reasons.push('reconciliation is not balanced');
  if (!applyLog) reasons.push('no migration/apply-log.json: run migrate --apply first');
  else if (applyLog.failed) reasons.push(`${applyLog.failed} migration call(s) failed`);

  const a = analyze(o.source);
  if (a.profile.source.sha256 !== evidence.source.sha256) reasons.push('the workbook is not the one the evidence was extracted from');
  const date1904 = a.profile.workbook.date1904;
  const fams = a.profile.formulas.families;
  const exclude = fams.filter((f) => f.flags.includes('external-reference')).flatMap((f) => cellsOf(f.ranges.join(',')).map((c) => ({ sheet: f.sheet, row: c.row, col: c.col })));
  const engine = await recalculate(a.workbook.data, exclude, [], date1904);

  const rulesOf = new Map<string, string[]>();
  for (const l of trace.links) if (l.kind === 'rule') for (const id of l.evidence) rulesOf.set(id, [...(rulesOf.get(id) ?? []), l.id]);
  const inScope = evidence.evidence.filter((e) => e.kind === 'formula' && rulesOf.has(e.id));
  const notInScope = evidence.evidence.filter((e) => e.kind === 'formula' && !rulesOf.has(e.id)).map((e) => e.id);

  const fetchFn = o.fetchFn ?? fetch;
  const cache = new Map<string, Promise<unknown>>();
  const get = (path: string, token?: string) => {
    const k = `${token ?? ''} ${path}`;
    if (!cache.has(k)) cache.set(k, fetchFn(`${o.api.replace(/\/$/, '')}${path}`, { headers: token ? { authorization: `Bearer ${o.tokens[token]}` } : {} }).then((r) => r.json()));
    return cache.get(k)!;
  };
  const rowRecord = (ref: string) => applyLog?.rows.find((r) => r.ref === ref && r.status !== 'failed');

  const targets: TargetResult[] = [];
  for (const e of inScope as Evidence[]) {
    const critical = MONEY.test(e.target ?? '') || (e.categories ?? []).some((c) => c === 'rounding' || c === 'aggregation');
    const res: TargetResult = { ev: e.id, target: e.target ?? e.range, rule: rulesOf.get(e.id)!, critical, cells: 0, passed: 0, failed: 0, excluded: 0, unchecked: 0, deviations: 0, approved: [], failures: [], excludedReasons: {} };
    const devs = (o.plan.deviations ?? []).filter((d) => d.target === e.target);
    const obs: ObserveSpec | undefined = o.plan.observe?.find((x) => x.target === e.target);
    for (const c of cellsOf(e.range)) {
      res.cells++;
      const sheet = e.sheet;
      // which migrated record holds this output?
      const rowsTable = o.plan.tables.find((t) => t.rows?.sheet === sheet);
      const formTable = o.plan.tables.find((t) => t.form?.sheet === sheet);
      const st = staging?.tables.find((t) => t.name === (rowsTable ?? formTable)?.name);
      const staged = rowsTable ? st?.rows.find((r) => r.row === c.row) : st?.rows[0];
      if (staged?.status === 'rejected') { res.excluded++; const why = `source row rejected: ${staged.reason}`; res.excludedReasons[why] = (res.excludedReasons[why] ?? 0) + 1; continue; }
      if (!obs || !staged) { res.unchecked++; res.uncheckedReason = !obs ? `no observe entry for ${e.target} in the migration plan` : 'no imported record holds this output'; continue; }
      const applied = rowRecord(staged.ref);
      if (!applied) { res.unchecked++; res.uncheckedReason = 'the record was not imported (run migrate --apply)'; continue; }
      const path = obs.path.replace('{id}', encodeURIComponent(applied.id ?? '')).replace('{parent.id}', encodeURIComponent(applied.parentId ?? ''));
      const body = await get(path, obs.token);
      let observed: unknown;
      if (obs.rows) {
        const list = dig(body, obs.rows);
        const el = Array.isArray(list) ? list.find((x) => String(dig(x, obs.match ?? 'sourceRef') ?? '').endsWith(`:${sheet}!${c.row}`)) : undefined;
        observed = el ? dig(el, obs.value) : undefined;
      } else observed = dig(body, obs.value);
      const expected = engine.value({ sheet, row: c.row, col: c.col });
      if (observed === undefined) { res.unchecked++; res.uncheckedReason = `the app returned no value at ${obs.value}`; continue; }
      const dev = devs.find((d) => !d.cells || d.cells.includes(`${sheet}!${c.addr}`));
      if (same(expected, observed, critical, date1904)) res.passed++;
      else if (dev) { res.deviations++; res.approved.push({ cell: `${sheet}!${c.addr}`, expected, observed, decision: dev.decision }); }
      else { res.failed++; if (res.failures.length < 10) res.failures.push({ cell: `${sheet}!${c.addr}`, expected, observed }); }
    }
    targets.push(res);
  }
  const sum = (k: 'passed' | 'failed' | 'deviations' | 'excluded' | 'unchecked') => targets.reduce((s, t) => s + t[k], 0);
  const summary = { inScope: targets.reduce((s, t) => s + t.cells, 0), checked: sum('passed') + sum('failed') + sum('deviations'), passed: sum('passed'), failed: sum('failed'), deviations: sum('deviations'), excluded: sum('excluded'), unchecked: sum('unchecked') };
  if (summary.failed) reasons.push(`${summary.failed} output(s) differ from the workbook`);
  const criticalUnchecked = targets.filter((t) => t.critical && t.unchecked).reduce((s, t) => s + t.unchecked, 0);
  if (criticalUnchecked) reasons.push(`${criticalUnchecked} money output(s) not checked`);
  else if (summary.unchecked) reasons.push(`${summary.unchecked} output(s) not checked`);
  if (!inScope.length) reasons.push('no rule of the business document cites formula evidence');
  const blocked = summary.failed > 0 || !staging || !staging.balanced || !applyLog || (applyLog?.failed ?? 0) > 0 || criticalUnchecked > 0 || a.profile.source.sha256 !== evidence.source.sha256 || !inScope.length;
  const status: ParityStatus = blocked ? 'BLOCKED' : summary.unchecked ? 'PARTIAL' : 'VERIFIED';
  return {
    schema: 'excel_to_anything_parity_report@1',
    source: evidence.source,
    status, reasons,
    summary,
    comparison: 'money (amount, price, total, tax…, rounding or aggregation rules): exact decimal; other numbers: relative 1e-9; dates: Excel serial vs ISO date; text: exact',
    oracle: `${engine.name}, recalculated from the workbook (cached values are not used as the oracle)`,
    targets, notInScope,
  };
}
