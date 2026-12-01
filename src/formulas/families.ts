/**
 * Formula families: formulas that are the same once written relative to their own cell (R1C1),
 * e.g. F2:F500 = ROUND(RC[-2]*RC[-1]*(1-RC[1]),0). One family is usually one business rule.
 */

export interface FormulaCell { sheet: string; row: number; col: number; formula: string }
export interface Family {
  id: string;
  sheet: string;
  r1c1: string;
  example: string;
  /** Address ranges covered, e.g. ["F2:F7"]. */
  ranges: string[];
  count: number;
  functions: string[];
  categories: string[];
  references: string[];
  flags: string[];
}

const colName = (n: number): string => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const colNum = (s: string): number => [...s.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
export const addr = (row: number, col: number) => `${colName(col)}${row}`;

const VOLATILE = new Set(['NOW', 'TODAY', 'RAND', 'RANDBETWEEN', 'RANDARRAY', 'OFFSET', 'INDIRECT', 'CELL', 'INFO']);
const DYNAMIC_REF = new Set(['OFFSET', 'INDIRECT']);
const CATEGORY: Record<string, string> = {
  VLOOKUP: 'lookup', HLOOKUP: 'lookup', XLOOKUP: 'lookup', LOOKUP: 'lookup', INDEX: 'lookup', MATCH: 'lookup', XMATCH: 'lookup', CHOOSE: 'lookup', OFFSET: 'lookup', INDIRECT: 'lookup',
  SUM: 'aggregation', SUMIF: 'aggregation', SUMIFS: 'aggregation', SUMPRODUCT: 'aggregation', COUNT: 'aggregation', COUNTA: 'aggregation', COUNTIF: 'aggregation', COUNTIFS: 'aggregation',
  AVERAGE: 'aggregation', AVERAGEIF: 'aggregation', AVERAGEIFS: 'aggregation', MAX: 'aggregation', MIN: 'aggregation', MAXIFS: 'aggregation', MINIFS: 'aggregation', SUBTOTAL: 'aggregation', AGGREGATE: 'aggregation',
  IF: 'condition', IFS: 'condition', AND: 'condition', OR: 'condition', NOT: 'condition', SWITCH: 'condition', XOR: 'condition',
  IFERROR: 'error-handling', IFNA: 'error-handling', ISERROR: 'error-handling', ISNA: 'error-handling', ISBLANK: 'error-handling',
  ROUND: 'rounding', ROUNDUP: 'rounding', ROUNDDOWN: 'rounding', MROUND: 'rounding', CEILING: 'rounding', FLOOR: 'rounding', INT: 'rounding', TRUNC: 'rounding',
  DATE: 'date', TODAY: 'date', NOW: 'date', EOMONTH: 'date', EDATE: 'date', YEAR: 'date', MONTH: 'date', DAY: 'date', WEEKDAY: 'date', NETWORKDAYS: 'date', DATEDIF: 'date', WORKDAY: 'date',
  TEXT: 'text', CONCAT: 'text', CONCATENATE: 'text', LEFT: 'text', RIGHT: 'text', MID: 'text', LEN: 'text', TRIM: 'text', UPPER: 'text', LOWER: 'text', SUBSTITUTE: 'text', TEXTJOIN: 'text', VALUE: 'text',
  FILTER: 'dynamic-array', SORT: 'dynamic-array', UNIQUE: 'dynamic-array', SEQUENCE: 'dynamic-array', LET: 'dynamic-array', LAMBDA: 'dynamic-array',
};

/** Split a formula into code and string literals so references inside "…" are left alone. */
function codeSegments(f: string): Array<{ code: boolean; text: string }> {
  const out: Array<{ code: boolean; text: string }> = [];
  let i = 0, start = 0;
  while (i < f.length) {
    if (f[i] === '"') {
      if (i > start) out.push({ code: true, text: f.slice(start, i) });
      let j = i + 1;
      while (j < f.length) { if (f[j] === '"' && f[j + 1] === '"') j += 2; else if (f[j] === '"') break; else j++; }
      out.push({ code: false, text: f.slice(i, j + 1) });
      i = start = j + 1;
    } else i++;
  }
  if (start < f.length) out.push({ code: true, text: f.slice(start) });
  return out;
}

// sheet prefix ('Sheet 1'! or Sheet1! or [Book.xlsx]Sheet1!), then a cell, a column range or a row range
const REF = /((?:'(?:[^']|'')+'|\[[^\]]+\][\w.]+|[A-Za-z_][\w.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\w(])|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![\w(])/g;

export interface RefMatch { sheet?: string; col: number; row?: number; colEnd?: number; rowEnd?: number; absRow?: boolean; absCol?: boolean }

const CELL_RANGE = /((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?\$?([A-Za-z]{1,3})\$?(\d+):\$?([A-Za-z]{1,3})\$?(\d+)(?![\w(])/g;

/** Replace every cell, cell-range or column reference outside string literals with what `fn` returns (null keeps it). */
export function mapRefs(formula: string, fn: (ref: RefMatch, text: string) => string | null): string {
  const unq = (s?: string) => s ? s.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : undefined;
  return codeSegments(formula.replace(/^=/, '')).map((seg) => {
    if (!seg.code) return seg.text;
    // replaced text is parked behind placeholders so the second pass never re-reads a replacement
    const parked: string[] = [];
    const park = (s: string) => `\u0001${parked.push(s) - 1}\u0001`;
    const ranged = seg.text.replace(CELL_RANGE, (m, sheet, c1, r1, c2, r2, offset: number, whole: string) => {
      if (/[\w.]/.test(whole[offset - 1] ?? '') && !sheet) return m;
      const out = fn({ sheet: unq(sheet), col: colNum(c1), row: +r1, colEnd: colNum(c2), rowEnd: +r2 }, m);
      return out === null ? m : park(out);
    });
    return ranged.replace(REF, (m, sheet, absC, c, absR, r, sheet2, _absC1, c1, _absC2, c2, offset: number, whole: string) => {
      const before = whole[offset - 1] ?? '';
      if (/[\w.]/.test(before) && !sheet && !sheet2) return m;
      if (c1 !== undefined) return fn({ sheet: unq(sheet2), col: colNum(c1), colEnd: colNum(c2) }, m) ?? m;
      if (colNum(c) > 16384) return m;
      return fn({ sheet: unq(sheet), col: colNum(c), row: +r, absRow: !!absR, absCol: !!absC }, m) ?? m;
    }).replace(/\u0001(\d+)\u0001/g, (_m, i) => parked[+i]);
  }).join('');
}

export function toR1C1(formula: string, row: number, col: number): { r1c1: string; refs: string[] } {
  const refs: string[] = [];
  const text = codeSegments(formula.replace(/^=/, '')).map((seg) => {
    if (!seg.code) return seg.text;
    return seg.text.replace(REF, (m, sheet, absC, c, absR, r, sheet2, absC1, c1, absC2, c2, offset: number, whole: string) => {
      const before = whole[offset - 1] ?? '';
      if (/[\w.]/.test(before) && !sheet && !sheet2) return m; // part of a name like LOG10 or Table1
      if (c1 !== undefined) {
        refs.push(`${sheet2 ?? ''}${c1}:${c2}`);
        const a = absC1 ? `C${colNum(c1)}` : `C[${colNum(c1) - col}]`;
        const b = absC2 ? `C${colNum(c2)}` : `C[${colNum(c2) - col}]`;
        return `${sheet2 ?? ''}${a}:${b}`;
      }
      if (colNum(c) > 16384) return m;
      refs.push(`${sheet ?? ''}${c}${r}`);
      const rr = absR ? `R${r}` : +r - row === 0 ? 'R' : `R[${+r - row}]`;
      const cc = absC ? `C${colNum(c)}` : colNum(c) - col === 0 ? 'C' : `C[${colNum(c) - col}]`;
      return `${sheet ?? ''}${rr}${cc}`;
    });
  }).join('');
  return { r1c1: text, refs };
}

export function functionsOf(formula: string): string[] {
  const names = new Set<string>();
  for (const seg of codeSegments(formula)) if (seg.code) for (const m of seg.text.matchAll(/([A-Za-z_][A-Za-z0-9_.]*)\s*\(/g)) names.add(m[1].toUpperCase().replace(/^_XLFN\.|^_XLWS\./, ''));
  return [...names];
}

/** Group formula cells into families; ranges are merged per column when rows are contiguous. */
export function families(cells: FormulaCell[], known?: Set<string>): Family[] {
  const groups = new Map<string, FormulaCell[]>();
  for (const c of cells) {
    const { r1c1 } = toR1C1(c.formula, c.row, c.col);
    const key = `${c.sheet}\u0000${r1c1}`;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(c);
  }
  const out: Family[] = [];
  for (const [key, list] of groups) {
    const [sheet, r1c1] = key.split('\u0000');
    list.sort((a, b) => a.col - b.col || a.row - b.row);
    const ranges: string[] = [];
    for (let i = 0; i < list.length;) {
      let j = i;
      while (j + 1 < list.length && list[j + 1].col === list[i].col && list[j + 1].row === list[j].row + 1) j++;
      ranges.push(i === j ? addr(list[i].row, list[i].col) : `${addr(list[i].row, list[i].col)}:${addr(list[j].row, list[j].col)}`);
      i = j + 1;
    }
    const fns = functionsOf(list[0].formula);
    const flags: string[] = [];
    if (fns.some((f) => VOLATILE.has(f))) flags.push('volatile');
    if (fns.some((f) => DYNAMIC_REF.has(f))) flags.push('dynamic-reference');
    if (/\[[^\]]+\]/.test(list[0].formula.replace(/"(?:[^"]|"")*"/g, '')) && /!/.test(list[0].formula)) flags.push('external-reference');
    if (known) for (const f of fns) if (!known.has(f)) flags.push(`unknown-function:${f}`);
    if (/\b(?:\d+\.\d+|\d{2,})\b/.test(r1c1.replace(/R\[?-?\d*\]?C\[?-?\d*\]?|R\d+|C\d+|"(?:[^"]|"")*"|'(?:[^']|'')*'!|\[[^\]]*\]/g, ''))) flags.push('literal-constant');
    if (fns.includes('IFERROR') || fns.includes('IFNA')) flags.push('error-masking');
    out.push({
      id: '', sheet, r1c1, example: list[0].formula, ranges, count: list.length,
      functions: fns, categories: [...new Set(fns.map((f) => CATEGORY[f]).filter(Boolean))], references: toR1C1(list[0].formula, list[0].row, list[0].col).refs, flags,
    });
  }
  const order = new Map<string, number>();
  for (const c of cells) if (!order.has(c.sheet)) order.set(c.sheet, order.size);
  out.sort((a, b) => (order.get(a.sheet)! - order.get(b.sheet)!) || b.count - a.count);
  out.forEach((f, i) => { f.id = `FF-${String(i + 1).padStart(3, '0')}`; });
  return out;
}
