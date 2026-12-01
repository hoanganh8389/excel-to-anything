/**
 * Read a ZIP central directory without decompressing anything, so size limits are checked
 * before any part is inflated (archive-bomb guard).
 */

export interface ZipEntry {
  name: string;
  compressed: number;
  uncompressed: number;
  method: number;
  encrypted: boolean;
}

export interface ZipLimits {
  /** Largest file accepted, in bytes. */
  maxFileBytes: number;
  /** Most entries in the archive. */
  maxEntries: number;
  /** Sum of uncompressed sizes. */
  maxUncompressedBytes: number;
  /** Largest uncompressed / compressed ratio for one entry bigger than 1 MB. */
  maxRatio: number;
}

export const DEFAULT_LIMITS: ZipLimits = {
  maxFileBytes: 100 * 1024 * 1024,
  maxEntries: 10_000,
  maxUncompressedBytes: 1024 * 1024 * 1024,
  maxRatio: 200,
};

export class ZipLimitError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function readZipDirectory(buf: Uint8Array): ZipEntry[] {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const min = Math.max(0, buf.length - 65557);
  let eocd = -1;
  for (let i = buf.length - 22; i >= min; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new ZipLimitError('ZIP-NO-DIRECTORY', 'not a complete ZIP archive (no end of central directory): the file is truncated or not an .xlsx');
  const count = view.getUint16(eocd + 10, true);
  const size = view.getUint32(eocd + 12, true);
  const offset = view.getUint32(eocd + 16, true);
  if (count === 0xffff || offset === 0xffffffff) throw new ZipLimitError('ZIP64', 'ZIP64 archives are not supported yet');
  if (offset + size > buf.length) throw new ZipLimitError('ZIP-NO-DIRECTORY', 'central directory points outside the file: truncated archive');
  const entries: ZipEntry[] = [];
  let p = offset;
  const dec = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new ZipLimitError('ZIP-CORRUPT', `bad central directory entry #${i}`);
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const compressed = view.getUint32(p + 20, true);
    const uncompressed = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, compressed, uncompressed, method, encrypted: (flags & 1) === 1 });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export function checkLimits(fileBytes: number, entries: ZipEntry[], limits: ZipLimits): void {
  if (fileBytes > limits.maxFileBytes) throw new ZipLimitError('LIMIT-FILE', `file is ${fileBytes} bytes, limit ${limits.maxFileBytes}`);
  if (entries.length > limits.maxEntries) throw new ZipLimitError('LIMIT-ENTRIES', `${entries.length} archive entries, limit ${limits.maxEntries}`);
  const total = entries.reduce((s, e) => s + e.uncompressed, 0);
  if (total > limits.maxUncompressedBytes) throw new ZipLimitError('LIMIT-EXPANDED', `expands to ${total} bytes, limit ${limits.maxUncompressedBytes}`);
  for (const e of entries) {
    if (e.encrypted) throw new ZipLimitError('ZIP-ENCRYPTED', `entry ${e.name} is encrypted`);
    if (e.name.includes('..') || e.name.startsWith('/') || e.name.includes('\\')) throw new ZipLimitError('ZIP-PATH', `unsafe entry name ${JSON.stringify(e.name)}`);
    if (e.uncompressed > 1024 * 1024 && e.compressed > 0 && e.uncompressed / e.compressed > limits.maxRatio) {
      throw new ZipLimitError('LIMIT-RATIO', `entry ${e.name} expands ${Math.round(e.uncompressed / e.compressed)}x, limit ${limits.maxRatio}x`);
    }
  }
}
