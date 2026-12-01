/**
 * One workbook, several apps (brief §3.1): a routing plan gives each app its tables and the events it
 * publishes / consumes. Each app gets its own business document; a rule that reads another app's table is
 * allowed only when the app consumes an event from that app (apps never read each other's tables). The event
 * wiring is then checked by Clone Everything's own `connect`.
 */
import { checkDoc, connect, toSpec } from 'clone-everything';
import { draftBusinessDoc } from './draft.ts';
import type { Draft } from './draft.ts';
import type { Extraction, ContextPack } from '../evidence/extract.ts';

export interface AppRoute {
  name: string;
  kit?: string;
  /** Table names as in business-context.json (tables[].name). */
  tables: string[];
  /** Sheets whose label/value forms belong to this app. */
  forms?: string[];
  publishes?: Array<{ event: string; when: string }>;
  consumes?: Array<{ event: string; from: string; does: string }>;
}
export interface RoutingPlan { schema: 'excel_to_anything_routing_plan@1'; note?: string; apps: AppRoute[] }
export interface SplitFinding { level: 'error' | 'warn'; code: string; app?: string; message: string }
export interface SplitResult { apps: Array<{ route: AppRoute; slug: string; draft: Draft; ready: boolean; routedKit: string }>; findings: SplitFinding[]; connect: unknown }

export const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function splitDrafts(x: Pick<Extraction, 'profile' | 'evidence' | 'context'>, plan: RoutingPlan): SplitResult {
  if (plan.schema !== 'excel_to_anything_routing_plan@1') throw new Error('routing plan schema must be excel_to_anything_routing_plan@1');
  const findings: SplitFinding[] = [];
  const ctx = x.context;
  const owner = new Map<string, string>();
  for (const a of plan.apps) for (const t of a.tables) {
    if (!ctx.tables.some((c) => c.name === t)) findings.push({ level: 'error', code: 'E2A-ROUTE-TABLE', app: a.name, message: `table ${t} is not in business-context.json (tables: ${ctx.tables.map((c) => c.name).join(', ')})` });
    if (owner.has(t)) findings.push({ level: 'error', code: 'E2A-ROUTE-OWNER', app: a.name, message: `table ${t} is already owned by ${owner.get(t)}: one owner per record` });
    else owner.set(t, a.name);
  }
  for (const t of ctx.tables) if (!owner.has(t.name)) findings.push({ level: 'warn', code: 'E2A-ROUTE-UNROUTED', message: `table ${t.name} belongs to no app` });
  const tableOf = (ref: string) => { const m = /^([^[!]+)[[!]/.exec(ref); return m?.[1]; };

  const apps: SplitResult['apps'] = [];
  for (const a of plan.apps) {
    const mine = new Set(a.tables);
    const forms = new Set(a.forms ?? []);
    const belongs = (where: string) => { const t = tableOf(where); return !!t && (mine.has(t) || forms.has(t)); };
    const rules = ctx.rules.filter((r) => belongs(r.where));
    // cross-app reads: a rule of this app reading a table owned by another app needs a consumed event from it
    for (const r of rules) {
      const reads = new Map<string, string[]>(); // other app → inputs it owns (direct or through other rules)
      for (const input of r.inputs) {
        const t = tableOf(input);
        const other = t && owner.get(t);
        if (other && other !== a.name && !(a.consumes ?? []).some((c) => c.from === other)) reads.set(other, [...(reads.get(other) ?? []), input]);
      }
      for (const [other, inputs] of reads) findings.push({ level: 'error', code: 'E2A-CROSS-APP-READ', app: a.name, message: `${r.ev} ${r.where} reads ${inputs.join(', ')}, owned by ${other}: consume an event from ${other} instead of reading its table` });
    }
    const keep = new Set([...rules.map((r) => r.ev), ...ctx.validations.filter((v) => belongs(v.where)).map((v) => v.ev)]);
    const sub: ContextPack = {
      ...ctx,
      tables: ctx.tables.filter((t) => mine.has(t.name)),
      forms: ctx.forms.filter((f) => forms.has(f.sheet)),
      rules,
      validations: ctx.validations.filter((v) => belongs(v.where)),
      questions: ctx.questions.filter((q) => !q.evidence.length || q.evidence.some((e) => keep.has(e))),
    };
    const evidence = { ...x.evidence, evidence: x.evidence.evidence.filter((e) => keep.has(e.id) || (e.target && belongs(e.target))) };
    const integrations = [
      ...(a.publishes ?? []).map((p) => `publishes ${p.event}: ${p.when}`),
      ...(a.consumes ?? []).map((c) => `consumes ${c.event} from ${c.from}: ${c.does}`),
    ];
    const draft = draftBusinessDoc({ profile: x.profile, evidence, context: sub }, { title: a.name, integrations });
    const routedKit = toSpec(draft.markdown).route.kit;
    if (a.kit && a.kit !== routedKit) findings.push({ level: 'warn', code: 'E2A-ROUTE-KIT', app: a.name, message: `routing plan says ${a.kit}, Clone Everything routes the document to ${routedKit}` });
    apps.push({ route: a, slug: slug(a.name), draft, ready: checkDoc(draft.markdown).ok, routedKit });
  }
  const report = connect(apps.map((p) => toSpec(p.draft.markdown)));
  for (const f of (report as { findings?: Array<{ level: string; code: string; message: string }> }).findings ?? []) findings.push({ level: f.level === 'error' ? 'error' : 'warn', code: f.code, message: f.message });
  return { apps, findings, connect: report };
}
