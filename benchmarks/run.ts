/**
 * Benchmark of the deterministic steps (no AI model): on every workbook with gold labels, structure
 * accuracy, recalculation parity, rules found, time and memory. Several runs, median time.
 *
 *   node benchmarks/run.ts [--runs 5] [--out benchmarks/results/<date>.json]
 *
 * The agent comparison (baseline vs Excel to Anything + Clone Everything + OpenSilk) is NOT measured here.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import os from 'node:os';
import { inspect, extract, recalculate } from '../mod.ts';
import { analyze } from '../src/inspect.ts';

const args = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(opt('--runs', '5'));
const FIX = (f: string) => fileURLToPath(new URL(`../research/poc/fixtures/${f}`, import.meta.url));
const KEYS = ['sheets', 'hidden', 'formulas', 'validations', 'merged', 'definedNames', 'tables'] as const;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const colNum = (s: string) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);

const rows = [];
for (const name of ['quotation', 'stale-cache', 'inventory', 'messy-report', 'hard', 'crosswriter', 'large']) {
  const file = FIX(`${name}.xlsx`);
  if (!existsSync(file)) { rows.push({ workbook: name, skipped: 'not generated (npm run fixtures in research/poc)' }); continue; }
  const gold = JSON.parse(readFileSync(FIX(`${name}.gold.json`), 'utf8'));
  const tInspect: number[] = [], tExtract: number[] = [];
  let p, x;
  for (let i = 0; i < RUNS; i++) {
    let t = performance.now(); p = inspect(file); tInspect.push(performance.now() - t);
    t = performance.now(); x = await extract(file); tExtract.push(performance.now() - t);
  }
  const got = {
    sheets: p!.workbook.sheets.map((s) => s.name), hidden: p!.workbook.sheets.filter((s) => s.state !== 'visible').map((s) => s.name),
    formulas: p!.formulas.count, validations: p!.workbook.validations.length, merged: p!.workbook.sheets.reduce((n, s) => n + s.merged, 0),
    definedNames: p!.workbook.definedNames.length, tables: p!.workbook.tables.length,
  };
  const structure = KEYS.filter((k) => JSON.stringify(got[k]) === JSON.stringify(gold.structure[k])).length;
  const a = analyze(file);
  const ext = a.profile.formulas.families.filter((f) => f.flags.includes('external-reference')).map((f) => { const m = /^([A-Z]+)(\d+)$/.exec(f.ranges[0])!; return { sheet: f.sheet, row: +m[2], col: colNum(m[1]) }; });
  const engine = await recalculate(a.workbook.data, ext, [], a.profile.workbook.date1904);
  let match = 0;
  const cells = Object.entries(gold.cells as Record<string, unknown>);
  for (const [ref, want] of cells) {
    const [sheet, cell] = ref.split('!'); const m = /^([A-Z]+)(\d+)$/.exec(cell)!;
    const v = engine.value({ sheet, row: +m[2], col: colNum(m[1]) });
    if (typeof want === 'number' ? typeof v === 'number' && Math.abs(v - want) <= 1e-9 * Math.max(1, Math.abs(want)) : v === want) match++;
  }
  rows.push({
    workbook: name, bytes: p!.source.bytes, formulas: p!.formulas.count, families: p!.formulas.families.length,
    structure: `${structure}/${KEYS.length}`, parity: `${match}/${cells.length}`,
    rules: x!.evidence.evidence.filter((e) => e.kind === 'formula').length,
    findings: x!.audit.findings.length, contextBytes: x!.sizes.contextBytes, workbookXmlBytes: x!.sizes.workbookXmlBytes,
    inspectMs: Math.round(median(tInspect)), extractMs: Math.round(median(tExtract)),
  });
  console.log(JSON.stringify(rows.at(-1)));
}
const result = {
  schema: 'excel_to_anything_benchmark@0',
  date: new Date().toISOString().slice(0, 10),
  scope: 'deterministic steps only (inspect, extract); the agent comparison is not measured',
  machine: { cpu: os.cpus()[0]?.model, threads: os.cpus().length, memoryGb: Math.round(os.totalmem() / 2 ** 30), os: `${os.platform()} ${os.release()}`, node: process.version },
  runs: RUNS, peakRssMb: Math.round(process.memoryUsage().rss / 2 ** 20),
  rows,
};
const out = opt('--out', `benchmarks/results/${result.date}.json`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
console.log(`wrote ${out}`);
