/**
 * Recalculation adapter (ADR-0001): Formualizer, behind a small interface so another engine can
 * replace it. Cells the inspect step marks unsupported are cleared before recalculation, because one
 * unresolved reference stops Formualizer's whole evaluateAll().
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface CellRef { sheet: string; row: number; col: number }
export interface TraceInput { sheet: string; row: number; col: number; formula: boolean }
export interface Engine {
  name: string;
  /** Recalculated value; Excel errors come back as strings such as "#DIV/0!". */
  value(ref: CellRef): unknown;
  /** Backward slice: every cell reached from the roots, values never included. */
  precedents(root: CellRef, limits?: { maxDepth?: number; maxNodes?: number }): { cells: TraceInput[]; truncated: boolean };
  excluded: CellRef[];
  recalcMs: number;
}

/** Installed version of a package whose exports hide package.json. */
export function packageVersion(name: string): string {
  try {
    let dir = dirname(fileURLToPath(import.meta.resolve(name)));
    for (let i = 0; i < 5; i++, dir = dirname(dir)) {
      const p = join(dir, 'package.json');
      if (existsSync(p)) { const j = JSON.parse(readFileSync(p, 'utf8')); if (j.name === name) return j.version; }
    }
  } catch { /* fall through */ }
  return 'unknown';
}

let ready: Promise<any> | null = null;
async function formualizer(): Promise<any> {
  if (!ready) {
    // Node 22–24 print an ExperimentalWarning when a package imports a .wasm module: hide that one line only.
    const emit = process.emitWarning;
    process.emitWarning = ((w: string | Error, ...rest: any[]) => {
      const type = typeof rest[0] === 'string' ? rest[0] : rest[0]?.type;
      if (type === 'ExperimentalWarning' && /WebAssembly/i.test(String(w))) return;
      return (emit as any).call(process, w, ...rest);
    }) as typeof process.emitWarning;
    ready = import('formualizer').then(async (m) => { await m.default(); return m; });
  }
  return ready;
}

export async function recalculate(data: Uint8Array, exclude: CellRef[], probes: CellRef[] = [], date1904 = false): Promise<Engine> {
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const fz = await formualizer();
  const wb = fz.Workbook.fromXlsxBytes(data);
  const excluded = [...exclude];
  for (const c of excluded) wb.setValue(c.sheet, c.row, c.col, null);
  const t0 = performance.now();
  try {
    wb.evaluateAll();
  } catch {
    // Find the cells that still abort evaluation, clear them, try once more.
    for (const p of probes) {
      try { wb.evaluateCell(p.sheet, p.row, p.col); } catch { wb.setValue(p.sheet, p.row, p.col, null); excluded.push(p); }
    }
    wb.evaluateAll();
  }
  const recalcMs = performance.now() - t0;
  return {
    name: `formualizer ${packageVersion('formualizer')}`,
    excluded,
    recalcMs,
    value: (r) => {
      try {
        const v = wb.sheet(r.sheet).getValue(r.row, r.col);
        return v instanceof Date ? (v.getTime() - epoch) / 86400000 : v; // dates as Excel serials, like the cached values
      } catch (e) { return `#ENGINE ${(e as Error).message.slice(0, 60)}`; }
    },
    precedents: (root, limits = {}) => {
      const t = wb.trace([{ sheet: root.sheet, row: root.row, column: root.col }], { direction: 'precedents', includeValues: false, maxDepth: limits.maxDepth ?? 12, maxNodes: limits.maxNodes ?? 4000 });
      const cells: TraceInput[] = [];
      for (const n of t.nodes ?? []) {
        const a = n.cell?.address;
        if (a) cells.push({ sheet: a.sheet, row: a.row, col: a.column, formula: !!n.cell.formula });
      }
      return { cells, truncated: !!t.truncation?.incomplete };
    },
  };
}
