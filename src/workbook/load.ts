/**
 * Load a workbook read-only: one read of the bytes, a hash, a file-type check, ZIP limits,
 * then SheetJS parses from memory. Nothing is ever written back.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { basename, extname } from 'node:path';
import { readZipDirectory, checkLimits, DEFAULT_LIMITS, ZipLimitError } from './zip.ts';
import type { ZipEntry, ZipLimits } from './zip.ts';

const require = createRequire(import.meta.url);
const XLSX: any = require('xlsx');

export type FileKind = 'xlsx' | 'xlsm' | 'xltx' | 'xltm' | 'xlsb' | 'cfb' | 'unknown';

export class RefusedError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface LoadedWorkbook {
  path: string;
  name: string;
  bytes: number;
  sha256: string;
  kind: FileKind;
  entries: ZipEntry[];
  /** Text of a part inside the package, or null. */
  part(name: string): string | null;
  hasPart(name: string): boolean;
  /** The bytes read once from disk (never written back). */
  data: Uint8Array;
  book: any;
}

const CFB_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

export function detectKind(buf: Uint8Array, path: string): FileKind {
  if (CFB_MAGIC.every((b, i) => buf[i] === b)) return 'cfb';
  if (buf[0] !== 0x50 || buf[1] !== 0x4b) return 'unknown';
  const ext = extname(path).toLowerCase().slice(1);
  if (ext === 'xlsm' || ext === 'xltx' || ext === 'xltm' || ext === 'xlsb') return ext;
  return 'xlsx';
}

export function loadWorkbook(path: string, limits: ZipLimits = DEFAULT_LIMITS): LoadedWorkbook {
  const buf = new Uint8Array(readFileSync(path));
  const sha256 = createHash('sha256').update(buf).digest('hex');
  const kind = detectKind(buf, path);
  if (kind === 'cfb') throw new RefusedError('FILE-CFB', 'this is an OLE container: a legacy .xls file or a password-protected workbook. Save it as .xlsx without a password and try again.');
  if (kind === 'unknown') throw new RefusedError('FILE-NOT-XLSX', 'not an Excel workbook (.xlsx is a ZIP package starting with "PK")');
  if (kind === 'xlsb') throw new RefusedError('FILE-XLSB', '.xlsb (binary workbook) is not supported yet: save as .xlsx');
  let entries: ZipEntry[];
  try {
    entries = readZipDirectory(buf);
    checkLimits(buf.length, entries, limits);
  } catch (e) {
    if (e instanceof ZipLimitError) throw new RefusedError(e.code, e.message);
    throw e;
  }
  const names = new Set(entries.map((e) => e.name));
  if (!names.has('xl/workbook.xml')) throw new RefusedError('FILE-NOT-XLSX', 'ZIP package without xl/workbook.xml: not a spreadsheet');
  let zip: any, book: any;
  try {
    zip = XLSX.CFB.read(buf, { type: 'buffer' });
    book = XLSX.read(buf, { type: 'buffer', cellFormula: true, cellNF: true, sheetStubs: true, cellDates: false, bookVBA: false, WTF: false });
  } catch (e) {
    throw new RefusedError('FILE-CORRUPT', `the workbook could not be parsed: ${(e as Error).message}`);
  }
  const dec = new TextDecoder();
  const part = (name: string): string | null => {
    if (!names.has(name)) return null;
    const f = XLSX.CFB.find(zip, `/${name}`);
    return f?.content ? dec.decode(f.content as Uint8Array) : null;
  };
  return { path, name: basename(path), bytes: buf.length, sha256, kind, entries, part, hasPart: (n) => names.has(n), data: buf, book };
}
