/**
 * Read the OOXML parts that no tested Node reader exposes reliably (ADR-0001): sheet visibility and
 * paths, data validations, Excel tables, defined names, external links, macros, data connections,
 * dynamic-array metadata, array and data-table formulas. Plain-text scanning of known parts only.
 */
import type { LoadedWorkbook } from './load.ts';

export interface SheetPart {
  name: string;
  state: 'visible' | 'hidden' | 'veryHidden';
  path: string;
}
export interface Validation { sheet: string; sqref: string; type: string; operator?: string; formula1?: string; formula2?: string; allowBlank: boolean }
export interface TableInfo { sheet: string; name: string; ref: string; columns: string[]; totalsRow: boolean }
export interface DefinedName { name: string; ref: string; scope?: string; hidden: boolean }
export interface OoxmlScan {
  sheets: SheetPart[];
  date1904: boolean;
  calcMode?: string;
  definedNames: DefinedName[];
  validations: Validation[];
  tables: TableInfo[];
  externalLinks: string[];
  hasMacros: boolean;
  hasConnections: boolean;
  hasPowerQuery: boolean;
  hasPivotTables: boolean;
  hasCharts: boolean;
  hasDynamicArrays: boolean;
  arrayFormulas: number;
  dataTables: number;
}

const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
export function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:]+)\s*=\s*"([^"]*)"/g)) out[m[1]] = decode(m[2]);
  return out;
}
const local = (k: string) => k.replace(/^.*:/, '');
function rels(lw: LoadedWorkbook, relsPath: string): Map<string, { target: string; type: string; mode?: string }> {
  const map = new Map<string, { target: string; type: string; mode?: string }>();
  const xml = lw.part(relsPath);
  if (!xml) return map;
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const a = attrs(m[0]);
    map.set(a.Id, { target: a.Target, type: a.Type ?? '', mode: a.TargetMode });
  }
  return map;
}
function resolve(base: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/').slice(0, -1);
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

export function scanOoxml(lw: LoadedWorkbook): OoxmlScan {
  const wbXml = lw.part('xl/workbook.xml') ?? '';
  const wbRels = rels(lw, 'xl/_rels/workbook.xml.rels');
  const sheets: SheetPart[] = [];
  for (const m of wbXml.matchAll(/<sheet\b[^>]*\/?>/g)) {
    const a = attrs(m[0]);
    const rid = Object.entries(a).find(([k]) => local(k) === 'id')?.[1] ?? '';
    const target = wbRels.get(rid)?.target ?? '';
    sheets.push({ name: a.name, state: (a.state as SheetPart['state']) ?? 'visible', path: target ? resolve('xl/workbook.xml', target) : '' });
  }
  const pr = attrs(/<workbookPr\b[^>]*>/.exec(wbXml)?.[0] ?? '');
  const calc = attrs(/<calcPr\b[^>]*>/.exec(wbXml)?.[0] ?? '');
  const definedNames: DefinedName[] = [];
  for (const m of wbXml.matchAll(/<definedName\b([^>]*)>([\s\S]*?)<\/definedName>/g)) {
    const a = attrs(m[1]);
    definedNames.push({ name: a.name, ref: decode(m[2]), scope: a.localSheetId !== undefined ? sheets[+a.localSheetId]?.name : undefined, hidden: a.hidden === '1' });
  }
  const validations: Validation[] = [];
  const tables: TableInfo[] = [];
  let arrayFormulas = 0, dataTables = 0, dynamic = false;
  for (const s of sheets) {
    const xml = s.path ? lw.part(s.path) : null;
    if (!xml) continue;
    for (const m of xml.matchAll(/<dataValidation\b([^>]*?)(?:\/>|>([\s\S]*?)<\/dataValidation>)/g)) {
      const a = attrs(m[1]);
      const f1 = /<formula1>([\s\S]*?)<\/formula1>/.exec(m[2] ?? '')?.[1];
      const f2 = /<formula2>([\s\S]*?)<\/formula2>/.exec(m[2] ?? '')?.[1];
      validations.push({ sheet: s.name, sqref: a.sqref ?? '', type: a.type ?? 'any', operator: a.operator, formula1: f1 && decode(f1), formula2: f2 && decode(f2), allowBlank: a.allowBlank === '1' });
    }
    arrayFormulas += (xml.match(/<f\b[^>]*\bt="array"/g) ?? []).length;
    dataTables += (xml.match(/<f\b[^>]*\bt="dataTable"/g) ?? []).length;
    if (/<c\b[^>]*\bcm="\d+"/.test(xml)) dynamic = true;
    const sRels = rels(lw, s.path.replace(/([^/]+)$/, '_rels/$1.rels'));
    for (const t of sRels.values()) {
      if (!/\/table$/.test(t.type)) continue;
      const tXml = lw.part(resolve(s.path, t.target));
      if (!tXml) continue;
      const a = attrs(/<table\b[^>]*>/.exec(tXml)?.[0] ?? '');
      const columns = [...tXml.matchAll(/<tableColumn\b[^>]*>/g)].map((c) => attrs(c[0]).name);
      tables.push({ sheet: s.name, name: a.displayName ?? a.name, ref: a.ref, columns, totalsRow: (a.totalsRowCount ?? '0') !== '0' });
    }
  }
  const externalLinks: string[] = [];
  for (const r of wbRels.values()) {
    if (!/\/externalLink$/.test(r.type)) continue;
    const p = resolve('xl/workbook.xml', r.target);
    const eRels = rels(lw, p.replace(/([^/]+)$/, '_rels/$1.rels'));
    const file = [...eRels.values()].find((x) => /externalLinkPath$/.test(x.type))?.target;
    externalLinks.push(file ?? p);
  }
  const names = lw.entries.map((e) => e.name);
  return {
    sheets,
    date1904: pr.date1904 === '1' || pr.date1904 === 'true',
    calcMode: calc.calcMode,
    definedNames,
    validations,
    tables,
    externalLinks,
    hasMacros: names.some((n) => /vbaProject\.bin$/i.test(n)),
    hasConnections: names.includes('xl/connections.xml'),
    hasPowerQuery: names.some((n) => /^customXml\/item\d+\.xml$/.test(n) && /DataMashup/.test(lw.part(n) ?? '')),
    hasPivotTables: names.some((n) => n.startsWith('xl/pivotTables/')),
    hasCharts: names.some((n) => n.startsWith('xl/charts/')),
    hasDynamicArrays: dynamic, // cells carrying cm="…" (spill metadata); xl/metadata.xml alone is written by some libraries for every file
    arrayFormulas,
    dataTables,
  };
}
