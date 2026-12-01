/**
 * The gate between a drafted business document and a build: Clone Everything's own check, plus
 * the Excel-specific conditions (answered questions, provenance of every rule and test, the
 * workbook unchanged since extract). `spec` runs only when the gate is open.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { checkDoc, toSpec, acceptanceChecklist, buildReportSkeleton } from 'clone-everything';
import type { EvidenceFile } from '../evidence/extract.ts';
import type { Traceability, TraceLink } from './draft.ts';

export interface GateFinding { level: 'error' | 'warn'; code: string; message: string; line?: number }
export interface GateResult { ready: boolean; app: string; findings: GateFinding[]; questions: { total: number; answered: number; blocking: number } }

const read = (dir: string, f: string) => readFileSync(join(dir, f), 'utf8');

/** Rows of questions.md: | Q1 | money | question | EV-… | answer | */
export function parseQuestions(md: string): Array<{ id: string; impact: string; ask: string; answer: string; line: number }> {
  const out: Array<{ id: string; impact: string; ask: string; answer: string; line: number }> = [];
  md.split(/\r?\n/).forEach((l, i) => {
    const m = /^\|\s*(Q\d+)\s*\|\s*(\w+)\s*\|(.*)\|\s*$/.exec(l);
    if (!m) return;
    const cells = m[3].split(/(?<!\\)\|/);
    out.push({ id: m[1], impact: m[2], ask: cells[0]?.trim() ?? '', answer: (cells[cells.length - 1] ?? '').trim(), line: i + 1 });
  });
  return out;
}

const RULE = /^\s*-\s*(BR-\d+)\s*:(.*)$/;
const TEST = /^\s*-\s*(AT-\d+)\s*:(.*)$/;

export function gate(dir: string, opts: { source?: string } = {}): GateResult {
  const findings: GateFinding[] = [];
  for (const f of ['business-doc.md', 'questions.md', 'excel-evidence.json', 'manifest.json']) {
    if (!existsSync(join(dir, f))) findings.push({ level: 'error', code: 'E2A-MISSING', message: `${f} is missing in ${dir}: run extract and draft first` });
  }
  if (findings.length) return { ready: false, app: '', findings, questions: { total: 0, answered: 0, blocking: 0 } };
  const doc = read(dir, 'business-doc.md');
  const ce = checkDoc(doc);
  for (const f of ce.findings) findings.push({ level: f.level, code: f.code, message: f.message, line: f.line });

  const qs = parseQuestions(read(dir, 'questions.md'));
  let blocking = 0;
  for (const q of qs) {
    if (q.answer) continue;
    const critical = q.impact === 'money' || q.impact === 'identity';
    if (critical) blocking++;
    findings.push({ level: critical ? 'error' : 'warn', code: 'E2A-QUESTION', message: `${q.id} (${q.impact}) is not answered: ${q.ask.slice(0, 140)}`, line: q.line });
  }

  const evidence: EvidenceFile = JSON.parse(read(dir, 'excel-evidence.json'));
  const ev = new Map(evidence.evidence.map((e) => [e.id, e]));
  const rules = new Set<string>();
  doc.split(/\r?\n/).forEach((l, i) => {
    const r = RULE.exec(l);
    if (r) {
      rules.add(r[1]);
      const ids = [...r[2].matchAll(/EV-\d{3,}/g)].map((m) => m[0]);
      if (!ids.length && !/\(new requirement\)/i.test(r[2])) findings.push({ level: 'error', code: 'E2A-PROVENANCE', message: `${r[1]} cites no evidence (EV-n) and is not marked "(new requirement)"`, line: i + 1 });
      for (const id of ids) {
        const e = ev.get(id);
        if (!e) findings.push({ level: 'error', code: 'E2A-PROVENANCE', message: `${r[1]} cites ${id}, which is not in excel-evidence.json`, line: i + 1 });
        else if (e.state === 'rejected') findings.push({ level: 'error', code: 'E2A-REJECTED', message: `${r[1]} cites ${id}, which a person rejected`, line: i + 1 });
        else if (e.state === 'unsupported') findings.push({ level: 'error', code: 'E2A-UNSUPPORTED', message: `${r[1]} cites ${id}, which could not be recalculated; describe the rule instead and mark it "(new requirement)"`, line: i + 1 });
      }
    }
  });
  doc.split(/\r?\n/).forEach((l, i) => {
    const t = TEST.exec(l);
    if (!t) return;
    const cited = [...t[2].matchAll(/BR-\d+/g)].map((m) => m[0]);
    if (!cited.length) findings.push({ level: 'error', code: 'E2A-PROVENANCE', message: `${t[1]} names no rule (BR-n)`, line: i + 1 });
    for (const b of cited) if (!rules.has(b)) findings.push({ level: 'error', code: 'E2A-PROVENANCE', message: `${t[1]} cites ${b}, which is not a business rule in the document`, line: i + 1 });
  });

  if (opts.source) {
    const manifest = JSON.parse(read(dir, 'manifest.json'));
    const sha = createHash('sha256').update(readFileSync(opts.source)).digest('hex');
    if (manifest.inputs?.[0]?.sha256 !== sha) findings.push({ level: 'error', code: 'E2A-SOURCE-CHANGED', message: 'the workbook changed since extract: run extract again' });
  }
  const ready = !findings.some((f) => f.level === 'error');
  return { ready, app: ce.app, findings, questions: { total: qs.length, answered: qs.filter((q) => q.answer).length, blocking } };
}

/** Rebuild the trace from the document as the person left it: BR / AT lines → evidence → source ranges. */
export function traceFromDoc(doc: string, evidence: EvidenceFile): Traceability {
  const ev = new Map(evidence.evidence.map((e) => [e.id, e]));
  const links: TraceLink[] = [];
  const ruleEv = new Map<string, string[]>();
  doc.split(/\r?\n/).forEach((l, i) => {
    const r = RULE.exec(l);
    if (r) {
      const ids = [...r[2].matchAll(/EV-\d{3,}/g)].map((m) => m[0]);
      ruleEv.set(r[1], ids);
      links.push({ id: r[1], kind: 'rule', evidence: ids, where: ids.map((id) => ev.get(id)).filter(Boolean).map((e) => `${e!.sheet}!${e!.range}`), line: i + 1 });
    }
  });
  doc.split(/\r?\n/).forEach((l, i) => {
    const t = TEST.exec(l);
    if (!t) return;
    const ids = [...t[2].matchAll(/BR-\d+/g)].flatMap((m) => ruleEv.get(m[0]) ?? []);
    links.push({ id: t[1], kind: 'test', evidence: ids, where: ids.map((id) => ev.get(id)).filter(Boolean).map((e) => `${e!.sheet}!${e!.range}`), line: i + 1 });
  });
  return { schema: 'excel_traceability@1', note: 'BR-n / AT-n of business-doc.md → evidence → workbook ranges. Written by spec from the confirmed document.', source: evidence.source, document: 'business-doc.md', links };
}

export interface SpecResult { gate: GateResult; written: string[] }

/** Write .clone/ (Clone Everything) and the final traceability, mark cited evidence confirmed. */
export function spec(dir: string, opts: { source?: string } = {}): SpecResult {
  const g = gate(dir, opts);
  if (!g.ready) return { gate: g, written: [] };
  const doc = read(dir, 'business-doc.md');
  const s = toSpec(doc);
  const out = join(dir, '.clone');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'business-spec.json'), JSON.stringify(s, null, 2) + '\n');
  writeFileSync(join(out, 'acceptance-tests.md'), acceptanceChecklist(s));
  writeFileSync(join(out, 'build-report.json'), JSON.stringify(buildReportSkeleton(s), null, 2) + '\n');
  const evidence: EvidenceFile = JSON.parse(read(dir, 'excel-evidence.json'));
  const trace = traceFromDoc(doc, evidence);
  const cited = new Set(trace.links.filter((l) => l.kind === 'rule').flatMap((l) => l.evidence));
  for (const e of evidence.evidence) if (cited.has(e.id) && (e.state === 'observed' || e.state === 'inferred')) e.state = 'confirmed';
  writeFileSync(join(dir, 'excel-evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  writeFileSync(join(dir, 'traceability.json'), JSON.stringify(trace, null, 2) + '\n');
  return { gate: g, written: ['.clone/business-spec.json', '.clone/acceptance-tests.md', '.clone/build-report.json', 'traceability.json', 'excel-evidence.json'] };
}
