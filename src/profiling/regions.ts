/**
 * Find the blocks on a sheet (tables, key-value forms, titles), their header rows, total row and
 * column profiles. Values are not copied into the profile unless samples are asked for.
 */
import { createRequire } from 'node:module';
import { addr } from '../formulas/families.ts';

const require = createRequire(import.meta.url);
const XLSX: any = require('xlsx');

export type CellKind = 'text' | 'number' | 'date' | 'bool' | 'error' | 'derived';
export interface Cell { row: number; col: number; kind: CellKind; text?: string; value?: unknown; formula?: string; cachedError?: string }
export interface Column {
  col: string;
  name: string;
  type: CellKind | 'mixed' | 'empty';
  nonEmpty: number;
  nullRate: number;
  distinctRatio: number;
  leadingZeroCodes: boolean;
  candidateKey: boolean;
  derived: boolean;
  refersTo?: string;
  samples?: unknown[];
}
export interface Region {
  id: string;
  sheet: string;
  range: string;
  kind: 'table' | 'form' | 'title' | 'cells';
  caption?: string;
  headerRows: number;
  dataRows: number;
  totalRow?: number;
  columns: Column[];
}

const KEY_NAME = /\b(id|code|no|number|ref|sku)\b|^mã|^số\s(hiệu|phiếu|chứng\stừ|hoá\sđơn|hóa\sđơn|đơn|hợp\sđồng)|^stt$/i;
const TOTAL = /^(grand\s+)?(sub)?total\b|^sum\b|^tổng|^cộng|^tong\s*cong/i;

export function readCells(ws: any): Map<string, Cell> {
  const cells = new Map<string, Cell>();
  for (const [a, c] of Object.entries<any>(ws)) {
    if (a.startsWith('!')) continue;
    const { r, c: col } = XLSX.utils.decode_cell(a);
    const formula = c.f as string | undefined;
    if (c.t === 'z' && !formula) continue;
    let kind: CellKind;
    if (formula) kind = 'derived';
    else if (c.t === 's' || c.t === 'str') kind = 'text';
    else if (c.t === 'b') kind = 'bool';
    else if (c.t === 'e') kind = 'error';
    else if (c.t === 'd' || (c.t === 'n' && c.z && XLSX.SSF.is_date(c.z))) kind = 'date';
    else kind = 'number';
    if (kind === 'text' && String(c.v).trim() === '') continue;
    cells.set(`${r + 1},${col + 1}`, { row: r + 1, col: col + 1, kind, text: typeof c.v === 'string' ? c.v : undefined, value: c.v, formula, cachedError: c.t === 'e' ? c.w : undefined });
  }
  return cells;
}

interface Box { r0: number; r1: number; c0: number; c1: number }

function split(occ: (r: number, c: number) => boolean, b: Box, depth = 0): Box[] {
  const rowEmpty = (r: number) => { for (let c = b.c0; c <= b.c1; c++) if (occ(r, c)) return false; return true; };
  const colEmpty = (c: number, r0: number, r1: number) => { for (let r = r0; r <= r1; r++) if (occ(r, c)) return false; return true; };
  const bands: Box[] = [];
  for (let r = b.r0; r <= b.r1; r++) {
    if (rowEmpty(r)) continue;
    let e = r;
    while (e + 1 <= b.r1 && !rowEmpty(e + 1)) e++;
    bands.push({ r0: r, r1: e, c0: b.c0, c1: b.c1 });
    r = e;
  }
  const out: Box[] = [];
  for (const band of bands) {
    const parts: Box[] = [];
    for (let c = band.c0; c <= band.c1; c++) {
      if (colEmpty(c, band.r0, band.r1)) continue;
      let e = c;
      while (e + 1 <= band.c1 && !colEmpty(e + 1, band.r0, band.r1)) e++;
      parts.push({ r0: band.r0, r1: band.r1, c0: c, c1: e });
      c = e;
    }
    for (const p of parts) {
      // a column split can leave empty rows inside: split once more
      const again = depth < 2 && (parts.length > 1 || bands.length > 1) ? split(occ, p, depth + 1) : [p];
      out.push(...(again.length ? again : [p]));
    }
  }
  return out;
}

export function regionsOf(sheet: string, ws: any, opts: { samples?: boolean; startId?: number } = {}): { regions: Region[]; cells: Map<string, Cell> } {
  const cells = readCells(ws);
  const merges: Box[] = (ws['!merges'] ?? []).map((m: any) => ({ r0: m.s.r + 1, r1: m.e.r + 1, c0: m.s.c + 1, c1: m.e.c + 1 }));
  const mergedOwner = new Map<string, string>();
  for (const m of merges) for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) mergedOwner.set(`${r},${c}`, `${m.r0},${m.c0}`);
  const occ = (r: number, c: number) => cells.has(`${r},${c}`) || (mergedOwner.has(`${r},${c}`) && cells.has(mergedOwner.get(`${r},${c}`)!));
  if (!cells.size) return { regions: [], cells };
  let r0 = Infinity, r1 = 0, c0 = Infinity, c1 = 0;
  for (const c of cells.values()) { r0 = Math.min(r0, c.row); r1 = Math.max(r1, c.row); c0 = Math.min(c0, c.col); c1 = Math.max(c1, c.col); }
  const boxes = split(occ, { r0, r1, c0, c1 });
  const at = (r: number, c: number) => cells.get(`${r},${c}`) ?? cells.get(mergedOwner.get(`${r},${c}`) ?? '');
  const regions: Region[] = [];
  let n = opts.startId ?? 0;
  for (const b of boxes) {
    const occupied = (r: number) => { const l: Cell[] = []; for (let c = b.c0; c <= b.c1; c++) { const x = cells.get(`${r},${c}`); if (x) l.push(x); } return l; };
    let top = b.r0, caption: string | undefined;
    if (b.r1 > b.r0 && b.c1 > b.c0 && occupied(top).length === 1 && occupied(top)[0].kind === 'text' && occupied(top + 1).length > 1) { caption = occupied(top)[0].text; top++; }
    const width = b.c1 - b.c0 + 1;
    const allText = (r: number) => { let any = false; for (let c = b.c0; c <= b.c1; c++) { const x = at(r, c); if (!x) continue; any = true; if (x.kind !== 'text') return false; } return any; };
    let header = 0;
    // A second (third) header row only under a row that groups columns with a horizontal merge:
    // a sheet whose data is all text (names, phones, e-mails) must not lose its first rows to the header.
    const groupsColumns = (r: number) => merges.some((m) => m.r0 === r && m.c1 > m.c0 && m.c0 >= b.c0 && m.c1 <= b.c1);
    while (header < 3 && top + header < b.r1 && allText(top + header) && (header === 0 || groupsColumns(top + header - 1))) header++;
    const firstData = top + header;
    let last = b.r1, totalRow: number | undefined;
    const lastCells = occupied(last);
    const firstText = lastCells.find((c) => c.kind === 'text')?.text ?? '';
    if (last > firstData && (TOTAL.test(firstText.trim()) || (lastCells.some((c) => c.formula && /^(SUBTOTAL|SUM|AGGREGATE)\(/i.test(c.formula)) && lastCells.filter((c) => c.formula).every((c) => /^(SUBTOTAL|SUM|AGGREGATE|ROUND)\(/i.test(c.formula!))))) { totalRow = last; last--; }
    const isForm = width === 2 && header === 0 && [...Array(b.r1 - top + 1).keys()].every((i) => at(top + i, b.c0)?.kind === 'text');
    const kind: Region['kind'] = b.r0 === b.r1 && occupied(b.r0).length === 1 ? 'title'
      : header > 0 && width >= 2 && last >= firstData ? 'table'
      : isForm ? 'form' : 'cells';
    const columns: Column[] = [];
    if (kind === 'table') {
      for (let c = b.c0; c <= b.c1; c++) {
        const names: string[] = [];
        for (let r = top; r < firstData; r++) { const x = at(r, c); if (x?.text && names.at(-1) !== x.text) names.push(x.text.trim()); }
        const values: Cell[] = [];
        for (let r = firstData; r <= last; r++) { const x = cells.get(`${r},${c}`); if (x) values.push(x); }
        const rows = last - firstData + 1;
        const kinds = new Map<CellKind, number>();
        for (const v of values) kinds.set(v.kind, (kinds.get(v.kind) ?? 0) + 1);
        const [topKind, topCount] = [...kinds].sort((a, b2) => b2[1] - a[1])[0] ?? ['empty', 0];
        const keyOf = (v: Cell) => (v.kind === 'text' ? `s:${v.text}` : `v:${String(v.value)}`);
        const distinct = new Set(values.map(keyOf)).size;
        const derived = values.length > 0 && values.every((v) => v.kind === 'derived');
        const col: Column = {
          col: addr(1, c).replace(/\d+$/, ''),
          name: names.join(' / ') || addr(1, c).replace(/\d+$/, ''),
          type: !values.length ? 'empty' : topCount / values.length >= 0.8 ? topKind as CellKind : 'mixed',
          nonEmpty: values.length,
          nullRate: rows ? +(1 - values.length / rows).toFixed(3) : 0,
          distinctRatio: values.length ? +(distinct / values.length).toFixed(3) : 0,
          leadingZeroCodes: values.some((v) => v.kind === 'text' && /^0\d+$/.test(v.text ?? '')),
          candidateKey: !derived && rows >= 2 && values.length === rows && distinct === rows && (KEY_NAME.test(names.join(' ')) ? topKind === 'text' || topKind === 'number' : topKind === 'text' && c === b.c0),
          derived,
        };
        if (opts.samples) col.samples = values.slice(0, 3).map((v) => v.value);
        (col as Column & { _values?: Set<string> })._values = new Set(values.filter((v) => v.kind !== 'derived').map(keyOf));
        columns.push(col);
      }
    }
    regions.push({
      id: `RG-${String(++n).padStart(3, '0')}`, sheet,
      range: `${addr(b.r0, b.c0)}:${addr(b.r1, b.c1)}`,
      kind, caption, headerRows: kind === 'table' ? header : 0,
      dataRows: kind === 'table' ? last - firstData + 1 : 0,
      totalRow, columns,
    });
  }
  return { regions, cells };
}

/** Mark columns whose values mostly appear in another table's candidate key. */
export function linkReferences(regions: Region[]): void {
  type C = Column & { _values?: Set<string> };
  const keys: Array<{ region: Region; col: C }> = [];
  for (const r of regions) for (const c of r.columns as C[]) if (c.candidateKey) keys.push({ region: r, col: c });
  for (const r of regions) for (const c of r.columns as C[]) {
    if (c.derived || c.candidateKey || c.refersTo || !c._values?.size) continue;
    for (const k of keys) {
      if (k.region === r || !k.col._values) continue;
      let hit = 0;
      for (const v of c._values) if (k.col._values.has(v)) hit++;
      if (hit / c._values.size >= 0.6 && hit >= 1 && !(c.candidateKey && k.col.candidateKey && r.sheet === k.region.sheet)) { c.refersTo = `${k.region.sheet}!${k.col.col} (${k.col.name}) in ${k.region.id}`; break; }
    }
  }
  for (const r of regions) for (const c of r.columns as C[]) delete c._values;
}
