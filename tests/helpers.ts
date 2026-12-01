// Small JSON Schema validator for the keywords the contracts use (no dependency):
// type, const, enum, pattern, required, properties, additionalProperties: false, items,
// and $ref (local "#/…" or "other.schema.json#/…", with sibling keywords merged).
import { readFileSync } from 'node:fs';

export type S = Record<string, any>;
type Resolve = (ref: string, from: URL) => { schema: S; url: URL };

function makeResolver(): Resolve {
  const cache = new Map<string, S>();
  const load = (u: URL) => { const k = u.href.replace(/#.*$/, ''); if (!cache.has(k)) cache.set(k, JSON.parse(readFileSync(new URL(k), 'utf8'))); return cache.get(k)!; };
  return (ref, from) => {
    const [file, pointer = ''] = ref.split('#');
    const url = file ? new URL(file, from) : from;
    const doc = load(url);
    const schema = pointer.split('/').filter(Boolean).reduce((o: S, k: string) => o?.[k], doc);
    if (!schema) throw new Error(`unresolved $ref ${ref} from ${from.href}`);
    return { schema, url };
  };
}

function walk(resolve: Resolve, url: URL, v: unknown, s: S, path: string, errs: string[]): void {
  if (s.$ref) {
    const r = resolve(s.$ref, url);
    const { $ref: _r, ...rest } = s;
    s = { ...r.schema, ...rest, properties: { ...(r.schema.properties ?? {}), ...(rest.properties ?? {}) }, required: [...(r.schema.required ?? []), ...(rest.required ?? [])] };
    url = r.url;
    if (s.$ref) return walk(resolve, url, v, s, path, errs);
  }
  if ('const' in s && v !== s.const) errs.push(`${path}: expected ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} not in ${s.enum.join(', ')}`);
  if (s.type) {
    const types = [s.type].flat();
    const t = v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
    if (!types.some((x: string) => x === t || (x === 'number' && t === 'integer'))) { errs.push(`${path}: ${t} is not ${types.join('|')}`); return; }
  }
  if (s.pattern && typeof v === 'string' && !new RegExp(s.pattern, 'u').test(v)) errs.push(`${path}: "${v}" does not match ${s.pattern}`);
  if (Array.isArray(v) && s.items) v.forEach((x, i) => walk(resolve, url, x, s.items, `${path}[${i}]`, errs));
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const r of s.required ?? []) if (!(r in (v as S))) errs.push(`${path}: missing ${r}`);
    for (const [k, x] of Object.entries(v as S)) {
      if (s.properties?.[k]) walk(resolve, url, x, s.properties[k], `${path}.${k}`, errs);
      else if (s.additionalProperties === false) errs.push(`${path}: unexpected property ${k}`);
    }
  }
}

/** contract: a file name in ../contracts, or a URL to any schema file. */
export function validate(contract: string | URL, value: unknown): string[] {
  const url = contract instanceof URL ? contract : new URL(`../contracts/${contract}`, import.meta.url);
  const resolve = makeResolver();
  const errs: string[] = [];
  walk(resolve, url, JSON.parse(JSON.stringify(value)), resolve('#', url).schema, '$', errs);
  return errs;
}
