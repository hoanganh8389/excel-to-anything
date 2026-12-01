// Small JSON Schema validator for the keywords the contracts use (no dependency).
import { readFileSync } from 'node:fs';

export type S = Record<string, any>;

function walk(schema: S, v: unknown, s: S, path: string, errs: string[]): void {
  if (s.$ref) s = s.$ref.split('/').slice(1).reduce((o: S, k: string) => o[k], schema);
  if ('const' in s && v !== s.const) errs.push(`${path}: expected ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} not in ${s.enum.join(', ')}`);
  if (s.type) {
    const types = [s.type].flat();
    const t = v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
    if (!types.some((x: string) => x === t || (x === 'number' && t === 'integer'))) { errs.push(`${path}: ${t} is not ${types.join('|')}`); return; }
  }
  if (s.pattern && typeof v === 'string' && !new RegExp(s.pattern).test(v)) errs.push(`${path}: "${v}" does not match ${s.pattern}`);
  if (Array.isArray(v) && s.items) v.forEach((x, i) => walk(schema, x, s.items, `${path}[${i}]`, errs));
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const r of s.required ?? []) if (!(r in (v as S))) errs.push(`${path}: missing ${r}`);
    for (const [k, x] of Object.entries(v as S)) {
      if (s.properties?.[k]) walk(schema, x, s.properties[k], `${path}.${k}`, errs);
      else if (s.additionalProperties === false) errs.push(`${path}: unexpected property ${k}`);
    }
  }
}


export function validate(contract: string, value: unknown): string[] {
  const schema: S = JSON.parse(readFileSync(new URL(`../contracts/${contract}`, import.meta.url), 'utf8'));
  const errs: string[] = [];
  walk(schema, JSON.parse(JSON.stringify(value)), schema, '$', errs);
  return errs;
}
