/**
 * migrate --apply: send the accepted rows to the app's API in plan order. One Idempotency-Key per workbook row
 * (or per batch), derived from the workbook hash and the cell reference, so a rerun replays instead of
 * duplicating. Stops at the first failure and reports it; never patches data to make a call pass.
 */
import type { MigrationPlan, Staging, StagedRow } from './stage.ts';

export interface AppliedRow { ref: string; table: string; status: 'sent' | 'replayed' | 'failed'; id?: string; parentId?: string; error?: string }
export interface ApplyLog { schema: 'excel_to_anything_apply_log@1'; source: { name: string; sha256: string }; api: string; at: string; sent: number; replayed: number; failed: number; rows: AppliedRow[] }

export const dig = (o: unknown, path: string): unknown => path.split('.').filter(Boolean).reduce((v: any, k) => (v == null ? undefined : Array.isArray(v) && /^\d+$/.test(k) ? v[Number(k)] : v[k]), o);
/** Fill a body template: "$field" → value; an object whose placeholders are all empty is dropped; empty keys are removed. */
export function render(tpl: unknown, values: Record<string, string>): unknown {
  const holes = (x: unknown): string[] => typeof x === 'string' ? (/^\$\w+$/.test(x) ? [x.slice(1)] : []) : Array.isArray(x) ? [] : x && typeof x === 'object' ? Object.values(x).flatMap(holes) : [];
  if (typeof tpl === 'string') return /^\$\w+$/.test(tpl) ? values[tpl.slice(1)] : tpl;
  if (Array.isArray(tpl)) return tpl.map((x) => render(x, values)).filter((x) => x !== undefined);
  if (tpl && typeof tpl === 'object') {
    const h = holes(tpl);
    if (h.length && h.every((f) => values[f] === undefined || values[f] === '')) return undefined;
    return Object.fromEntries(Object.entries(tpl).map(([k, v]) => [k, render(v, values)]).filter(([, v]) => v !== undefined));
  }
  return tpl;
}

export const keyFor =(sha: string, what: string) => `xlsx-${sha.slice(0, 12)}-${what.replace(/[^A-Za-z0-9]+/g, '-')}`.slice(0, 128);

export async function apply(plan: MigrationPlan, staging: Staging, api: string, tokens: Record<string, string>, fetchFn: typeof fetch = fetch): Promise<ApplyLog> {
  const log: ApplyLog = { schema: 'excel_to_anything_apply_log@1', source: staging.source, api, at: new Date().toISOString(), sent: 0, replayed: 0, failed: 0, rows: [] };
  const ids = new Map<string, Map<string, string>>(); // table → key value → created id
  const sha = staging.source.sha256;
  const send = async (token: string | undefined, method: string, path: string, body: unknown, key: string) => {
    const res = await fetchFn(`${api.replace(/\/$/, '')}${path}`, {
      method,
      headers: { 'content-type': 'application/json', 'idempotency-key': key, ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || json?.ok === false) throw new Error(`${method} ${path} → ${res.status} ${json?.error?.code ?? ''} ${json?.error?.message ?? ''}`.trim());
    return json;
  };
  const tokenOf = (name?: string) => { if (!name) return undefined; const t = tokens[name]; if (!t) throw new Error(`no --token ${name}=… given`); return t; };
  for (const t of plan.tables) {
    if (!t.target) continue;
    const st = staging.tables.find((x) => x.name === t.name)!;
    const rows = st.rows.filter((r) => r.status === 'accepted');
    if (!rows.length) continue;
    const fields = t.target.body ?? Object.keys(t.fields);
    const bodyOf = (r: StagedRow) => t.target!.bodyTemplate !== undefined ? render(t.target!.bodyTemplate, { ...r.values, sourceRef: `${sha.slice(0, 12)}:${r.ref}` }) : ({ ...Object.fromEntries(fields.filter((f) => r.values[f] !== undefined).map((f) => [f, r.values[f]])), ...(t.target!.sourceRefField ? { [t.target!.sourceRefField]: `${sha.slice(0, 12)}:${r.ref}` } : {}) });
    const record = (r: StagedRow, json: any, parentId?: string) => {
      const replay = json?.meta?.idempotency === 'replayed';
      log.sent++; if (replay) log.replayed++;
      const id = t.target!.id ? String(dig(json, t.target!.id) ?? '') : undefined;
      if (id && t.key) (ids.get(t.name) ?? ids.set(t.name, new Map()).get(t.name)!).set(r.values[t.key], id);
      log.rows.push({ ref: r.ref, table: t.name, status: replay ? 'replayed' : 'sent', ...(id ? { id } : {}), ...(parentId ? { parentId } : {}) });
    };
    try {
      if (t.target.batch) {
        const json = await send(tokenOf(t.target.token), t.target.method, t.target.path, { [t.target.batch]: rows.map(bodyOf) }, keyFor(sha, `${t.name}-batch`));
        for (const r of rows) record(r, json);
      } else {
        for (const r of rows) {
          let path = t.target.path, parentId: string | undefined;
          if (t.parent) {
            parentId = ids.get(t.parent.table)?.get(r.values[t.parent.field]);
            if (!parentId) throw new Error(`${r.ref}: parent ${t.parent.table} ${r.values[t.parent.field]} was not created`);
            path = path.replace('{parent.id}', encodeURIComponent(parentId));
          }
          try { record(r, await send(tokenOf(t.target.token), t.target.method, path, bodyOf(r), keyFor(sha, r.ref)), parentId); }
          catch (e) { log.failed++; log.rows.push({ ref: r.ref, table: t.name, status: 'failed', error: (e as Error).message }); return log; }
        }
      }
    } catch (e) {
      log.failed++; log.rows.push({ ref: rows[0].ref, table: t.name, status: 'failed', error: (e as Error).message });
      return log;
    }
  }
  return log;
}
