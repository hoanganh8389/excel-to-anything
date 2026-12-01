/**
 * Draft a Clone Everything business document from an extraction. Only what the workbook proves is
 * written as fact; everything a person must decide is left as "<to confirm: …>", which Clone
 * Everything's check reports as a placeholder, so nothing is built until a person answers.
 */
import type { Extraction, Evidence } from '../evidence/extract.ts';

export interface TraceLink {
  id: string;
  kind: 'record' | 'master-data' | 'report' | 'rule' | 'workflow' | 'test' | 'out-of-scope';
  evidence: string[];
  where: string[];
  line: number;
}
export interface Traceability {
  schema: 'excel_traceability@1';
  note: string;
  source: { name: string; sha256: string };
  document: 'business-doc.md';
  links: TraceLink[];
}
export interface Draft { markdown: string; trace: Traceability }

const MASTER: Array<[RegExp, string]> = [
  [/\b(items?|products?|sku|goods|materials?)\b|hàng|sản phẩm|vật tư|mặt hàng/i, 'item'],
  [/\b(customers?|clients?)\b|khách/i, 'customer'],
  [/\b(suppliers?|vendors?)\b|nhà cung cấp|\bncc\b/i, 'supplier'],
  [/\b(partners?)\b|đối tác/i, 'partner'],
  [/\b(employees?|staff|salesperson|sales rep)\b|nhân viên/i, 'employee'],
  [/\b(branch(es)?|stores?|shops?)\b|chi nhánh|cửa hàng/i, 'branch'],
  [/\b(warehouses?)\b|^kho\b/i, 'warehouse'],
  [/\b(units?|uom)\b|đơn vị tính|\bđvt\b/i, 'unit'],
];
const masterOf = (text: string) => MASTER.find(([re]) => re.test(text))?.[1];
const STATUS = /status|state|stage|trạng thái|tình trạng/i;
/** A column that identifies something (code, id, "Item"), as opposed to describing it ("Item name"). */
const IDENT = /\b(code|id|no|number|sku|ref)\b|^mã|^số hiệu|^(items?|products?|customers?|clients?|suppliers?|vendors?|partners?|employees?|branch|warehouse|khách hàng|nhà cung cấp|nhân viên|chi nhánh|kho|mặt hàng|hàng hoá|hàng hóa)$/i;

function titleOf(file: string): string {
  const base = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return base.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export interface DraftOptions { title?: string; integrations?: string[] }
export function draftBusinessDoc(x: Pick<Extraction, 'profile' | 'evidence' | 'context'>, opts: DraftOptions = {}): Draft {
  const ctx = x.context;
  const ev = x.evidence.evidence;

  const lines: string[] = [];
  const links: TraceLink[] = [];
  const push = (s = '') => { lines.push(s); return lines.length; };
  const link = (l: Omit<TraceLink, 'line'>, line: number) => links.push({ ...l, line });

  // which tables are master data: referenced by another table, no computed columns, name maps to Core master data
  const referenced = new Set(ctx.tables.flatMap((t) => t.columns.map((c) => c.refersTo).filter(Boolean) as string[]).map((r) => r.replace(/\[.*$/, '')));
  const label = (t: typeof ctx.tables[number]) => t.name;
  const masters = new Map<string, string>();
  for (const t of ctx.tables) {
    const keyCol = t.columns.find((c) => c.key);
    const kind = masterOf(`${label(t)} ${keyCol?.name ?? ''}`);
    const computed = t.columns.some((c) => c.type === 'derived');
    if (kind && !computed && (referenced.has(t.sheet) || referenced.has(label(t)))) masters.set(`${t.sheet}!${t.range}`, kind);
  }

  push(`# App: ${opts.title ?? titleOf(x.profile.source.name)}`);
  push();
  push(`<!-- Drafted by excel-to-anything from ${x.profile.source.name} (sha256 ${x.profile.source.sha256.slice(0, 16)}…).`);
  push('     Facts come from the workbook; each rule names its evidence (EV-n in excel-evidence.json).');
  push('     Replace every "<to confirm: …>" with the answer, then run: excel-to-anything check <run folder> -->');
  push();
  push('## Purpose');
  push();
  const sheets = x.profile.workbook.sheets.map((s) => s.name).join(', ');
  push(`<to confirm: who uses this app and which problem it removes. The workbook has the sheets ${sheets}.>`);
  push();
  push('## Users and roles');
  push();
  push('<!-- "their own …" = sees only own records; "their branch" = branch scope; otherwise everything. -->');
  push('- <to confirm: role>: <to confirm: what this role can do, and on whose records>');
  push();

  const masterLines: string[] = [];
  for (const [where, kind] of masters) masterLines.push(`${kind}|${where}`);
  const fieldRefs = new Set<string>();
  const recordLine = (name: string, cols: Array<{ name: string; refersTo?: string; type?: string }>) => cols.map((c) => {
    const target = c.refersTo ? ctx.tables.find((t) => c.refersTo!.startsWith(`${label(t)}[`) || c.refersTo!.startsWith(`${t.sheet}[`)) : undefined;
    const kind = target ? masters.get(`${target.sheet}!${target.range}`) : undefined;
    const byName = c.type !== 'derived' && IDENT.test(c.name.trim()) ? masterOf(c.name) : undefined;
    const m = kind ?? (byName && byName !== masterOf(name) ? byName : undefined);
    if (m) fieldRefs.add(m);
    return m ? `${c.name} (${m})` : c.name;
  }).join(', ');

  // records first (they reveal which master data the fields point to), printed after the master data
  const recordEntries: Array<{ name: string; text: string; evidence: string[]; where: string[] }> = [];
  const reportEntries: typeof recordEntries = [];
  for (const t of ctx.tables) {
    if (masters.has(`${t.sheet}!${t.range}`)) continue;
    const name = label(t);
    // only computed columns next to a key: a summary of other tables, i.e. a report
    const nonKey = t.columns.filter((c) => !c.key);
    if (nonKey.length && nonKey.every((c) => c.type === 'derived')) {
      const key = t.columns.find((c) => c.key)?.name;
      reportEntries.push({ name, text: `${nonKey.map((c) => c.name).join(', ')}${key ? ` by ${key}` : ''}`, evidence: nonKey.map((c) => c.rule).filter(Boolean) as string[], where: [`${t.sheet}!${t.range}`] });
      continue;
    }
    recordEntries.push({ name, text: recordLine(name, t.columns), evidence: ev.filter((e) => (e.kind === 'key' || e.kind === 'reference') && e.target?.startsWith(`${label(t)}[`)).map((e) => e.id), where: [`${t.sheet}!${t.range}`] });
  }
  const formSheets = [...new Set(ctx.forms.map((f) => f.sheet))];
  for (const sheet of formSheets) {
    if (recordEntries.some((r) => r.name === sheet)) continue;
    const forms = ctx.forms.filter((f) => f.sheet === sheet);
    const derived = ctx.rules.filter((r) => r.where.startsWith(`${sheet}[`)).map((r) => r.where.slice(sheet.length + 1, -1));
    const fields = [...new Set([...forms.flatMap((f) => f.fields), ...derived])];
    if (fields.length < 2) continue;
    recordEntries.push({ name: sheet, text: recordLine(sheet, fields.map((n) => ({ name: n }))), evidence: [], where: forms.map((f) => `${sheet}!${f.range}`) });
  }

  const masterKinds = [...new Set([...masters.values(), ...fieldRefs])];
  push('## Master data');
  push();
  push('<!-- Shared lists OpenSilk Core already owns: reference them, never recreate them. -->');
  if (masterKinds.length) {
    for (const kind of masterKinds) {
      const from = [...masters].filter(([, k]) => k === kind).map(([w]) => w);
      const t = ctx.tables.find((tb) => from.includes(`${tb.sheet}!${tb.range}`));
      const n = push(`- ${kind}${t ? ` (from ${label(t)}: ${t.columns.map((c) => c.name).join(', ')})` : ''}`);
      link({ id: `master:${kind}`, kind: 'master-data', evidence: ev.filter((e) => e.kind === 'key' && t && e.target?.startsWith(`${label(t)}[`)).map((e) => e.id), where: from }, n);
    }
  } else push('- <to confirm: which shared lists this app uses (customer, supplier, item, employee, branch)>');
  push();

  push('## Records');
  push();
  push('<!-- One line per thing the app keeps, fields after the colon. "field (item)" points to master data. -->');
  for (const r of recordEntries) {
    const n = push(`- ${r.name}: ${r.text}`);
    link({ id: `record:${r.name}`, kind: 'record', evidence: r.evidence, where: r.where }, n);
  }
  if (!recordEntries.length) push('- <to confirm: the things the app keeps; no table was found in the workbook>');
  push();

  const lists = ev.filter((e) => e.kind === 'validation' && / one of /.test(e.reads) && STATUS.test(e.target ?? ''));
  if (lists.length) {
    push('## Workflow');
    push();
    push('<!-- States read from a list validation; the order and the allowed moves are a question for the user. -->');
    for (const e of lists) {
      const states = /one of "?([^"]+)"?$/.exec(e.reads)?.[1].split(',').map((s) => s.trim()).filter(Boolean) ?? [];
      const record = (e.target ?? '').replace(/\[.*$/, '');
      const n = push(`- ${record}: ${states.join(' -> ')}`);
      link({ id: `workflow:${record}`, kind: 'workflow', evidence: [e.id], where: [`${e.sheet}!${e.range}`] }, n);
    }
    push();
  }

  if (reportEntries.length) {
    push('## Reports');
    push();
    for (const r of reportEntries) {
      const n = push(`- ${r.name}: ${r.text}${r.evidence.length ? ` (${r.evidence.join(', ')})` : ''}`);
      link({ id: `report:${r.name}`, kind: 'report', evidence: r.evidence, where: r.where }, n);
    }
    push();
  }

  push('## Business rules');
  push();
  const rules: Array<{ id: string; e: Evidence }> = [];
  const ruleEvidence = ev.filter((e) => (e.kind === 'formula' && e.state !== 'unsupported') || (e.kind === 'validation' && !lists.includes(e)));
  for (const e of ruleEvidence) {
    const id = `BR-${rules.length + 1}`;
    rules.push({ id, e });
    const text = e.kind === 'formula' ? e.reads : `${e.target} must be ${e.reads.replace(/^[^:]+:\s*/, '')}`;
    const n = push(`- ${id}: ${text} (${e.id})`);
    link({ id, kind: 'rule', evidence: [e.id], where: [`${e.sheet}!${e.range}`] }, n);
  }
  if (!rules.length) push('- <to confirm: the rules the app must enforce; the workbook has no formulas or validations>');
  push();

  if (opts.integrations?.length) {
    push('## Integrations');
    push();
    push('<!-- Events between apps go through the OpenSilk outbox / inbox; an app never reads the tables of another app. -->');
    for (const i of opts.integrations) push(`- ${i}`);
    push();
  }

  push('## Acceptance tests');
  push();
  push('<!-- One per rule. Expected values come from the workbook rows (parity), checked again after the build. -->');
  rules.forEach(({ id, e }, i) => {
    const at = `AT-${i + 1}`;
    const text = e.kind === 'formula'
      ? `Given the rows of the workbook (${e.recalc?.checked ?? 0} checked), when the app computes ${e.target}, then every value equals the workbook's recalculated value (${id}).`
      : `Given a value that breaks "${e.reads.replace(/^[^:]+:\s*/, '')}", when it is saved in ${e.target}, then it is rejected (${id}).`;
    const n = push(`- ${at}: ${text}`);
    link({ id: at, kind: 'test', evidence: [e.id], where: [`${e.sheet}!${e.range}`] }, n);
  });
  push();

  push('## Out of scope');
  push();
  const unsupported = ev.filter((e) => e.state === 'unsupported');
  for (const e of unsupported) {
    const n = push(`- ${e.reads}: not recalculated (${e.flags?.includes('external-reference') ? 'reads another workbook' : 'unsupported function'}), the user describes it (${e.id})`);
    link({ id: `out:${e.id}`, kind: 'out-of-scope', evidence: [e.id], where: [`${e.sheet}!${e.range}`] }, n);
  }
  for (const u of ctx.unsupported.filter((s) => !/UNS-EXTERNAL-REFERENCE|UNS-UNKNOWN-FUNCTION/.test(s))) push(`- ${u}`);
  push('- Anything the workbook does not show (printing, e-mail, imports from other systems) until the user asks for it');
  push();

  return {
    markdown: lines.join('\n'),
    trace: { schema: 'excel_traceability@1', note: 'Links every line of business-doc.md drafted from the workbook to its evidence. A rule a person adds must be marked "(new requirement)".', source: { name: x.profile.source.name, sha256: x.profile.source.sha256 }, document: 'business-doc.md', links },
  };
}

export { masterOf };
