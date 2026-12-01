/**
 * Business names for cells: a data cell of a table is its column ("Lines[Qty]"), a value next to a
 * label is that label ("Quote[Quote no]"). Formulas are rewritten with these names so a person can
 * read the rule without opening Excel.
 */
import type { Region, Cell } from '../profiling/regions.ts';
import { mapRefs, addr } from '../formulas/families.ts';

interface Box { region: Region; r0: number; r1: number; c0: number; c1: number; firstData: number; lastData: number }
const colNum = (s: string) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
function box(region: Region): Box {
  const [a, b] = region.range.split(':');
  const p = (x: string) => { const m = /^([A-Z]+)(\d+)$/.exec(x)!; return { c: colNum(m[1]), r: +m[2] }; };
  const s = p(a), e = p(b ?? a);
  const firstData = s.r + (region.caption ? 1 : 0) + region.headerRows;
  return { region, r0: s.r, r1: e.r, c0: s.c, c1: e.c, firstData, lastData: firstData + region.dataRows - 1 };
}

export interface Namer {
  /** Name of a table: the sheet when it holds one table, else its caption, else sheet#n (n-th table on the sheet). */
  table(region: Region): string;
  /** Name of one cell as seen from a formula on (fromSheet, fromRow). */
  cell(sheet: string, row: number, col: number, fromSheet?: string, fromRow?: number): string;
  /** Name of a whole column reference. */
  column(sheet: string, col: number): string;
  describe(formula: string, sheet: string, row: number): string;
}

export function namer(regions: Region[], cells: Map<string, Map<string, Cell>>): Namer {
  const boxes = regions.map(box);
  const find = (sheet: string, row: number, col: number) => boxes.find((b) => b.region.sheet === sheet && row >= b.r0 && row <= b.r1 && col >= b.c0 && col <= b.c1);
  const colName = (b: Box, col: number) => b.region.columns.find((c) => colNum(c.col) === col)?.name;
  const prefix = (sheet: string, from?: string) => (sheet === from ? '' : sheet);
  const perSheet = new Map<string, number>();
  for (const r of regions) if (r.kind === 'table') perSheet.set(r.sheet, (perSheet.get(r.sheet) ?? 0) + 1);
  const nth = new Map<Region, number>();
  for (const r of regions) if (r.kind === 'table') nth.set(r, [...nth.keys()].filter((x) => x.sheet === r.sheet).length + 1);
  const table = (r: Region) => (perSheet.get(r.sheet) ?? 0) <= 1 ? r.sheet : r.caption ? r.caption : `${r.sheet}#${nth.get(r) ?? 0}`;
  const api: Namer = {
    table,
    cell(sheet, row, col, fromSheet, fromRow) {
      const b = find(sheet, row, col);
      if (b && b.region.kind === 'table') {
        const name = colName(b, col);
        const fromSame = sheet === fromSheet && fromRow !== undefined && fromRow >= b.r0 && fromRow <= b.r1;
        if (name && row >= b.firstData && row <= b.lastData) return sheet === fromSheet && row === fromRow ? `[${name}]` : `${table(b.region)}[${name}]`;
        if (name && b.region.totalRow === row) return `${fromSame ? '' : table(b.region)}[${name} total]`;
      }
      const left = cells.get(sheet)?.get(`${row},${col - 1}`);
      if (left?.kind === 'text' && left.text && left.text.length <= 40) return `${prefix(sheet, fromSheet)}[${left.text.trim()}]`;
      return `${sheet === fromSheet ? '' : `${sheet}!`}${addr(row, col)}`;
    },
    column(sheet, col) {
      const b = boxes.find((x) => x.region.sheet === sheet && x.region.kind === 'table' && col >= x.c0 && col <= x.c1);
      const name = b && colName(b, col);
      // a whole column crossing several tables of one sheet names the column only if one table owns it
      const owners = boxes.filter((x) => x.region.sheet === sheet && x.region.kind === 'table' && col >= x.c0 && col <= x.c1);
      return name && owners.length === 1 ? `${table(b!.region)}[${name}]` : `${sheet}!${addr(1, col).replace(/\d+$/, '')}:${addr(1, col).replace(/\d+$/, '')}`;
    },
    describe(formula, sheet, row) {
      return mapRefs(formula, (ref, text) => {
        const s = ref.sheet ?? sheet;
        if (ref.rowEnd !== undefined) {
          // A1:A5 in one table column → Table[Col]; A1:C5 over a table → Table or Table[First..Last];
          // anything else keeps its address as one piece (never split into two cell names)
          const b = find(s, ref.row!, ref.col);
          const rowsInside = b && b.region.kind === 'table' && ref.row! >= b.firstData - 1 && ref.rowEnd <= b.lastData + 1 && ref.rowEnd >= b.firstData;
          if (!rowsInside || ref.colEnd! > b!.c1) return text;
          if (ref.colEnd === ref.col) { const name = colName(b!, ref.col); return name ? `${table(b!.region)}[${name}]` : text; }
          if (ref.col === b!.c0 && ref.colEnd === b!.c1) return table(b!.region);
          const first = colName(b!, ref.col), last = colName(b!, ref.colEnd!);
          return first && last ? `${table(b!.region)}[${first}..${last}]` : text;
        }
        if (ref.colEnd !== undefined) return ref.colEnd === ref.col ? api.column(s, ref.col) : null;
        return api.cell(s, ref.row!, ref.col, sheet, row);
      });
    },
  };
  return api;
}
