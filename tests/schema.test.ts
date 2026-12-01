// Every profile the CLI writes must match contracts/workbook-profile.schema.json.
// A small validator for the keywords the schema uses (no dependency).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inspect } from '../mod.ts';

type S = Record<string, any>;
const schema: S = JSON.parse(readFileSync(new URL('../contracts/workbook-profile.schema.json', import.meta.url), 'utf8'));

function check(v: unknown, s: S, path: string, errs: string[]): void {
  if (s.$ref) s = s.$ref.split('/').slice(1).reduce((o: S, k: string) => o[k], schema);
  if ('const' in s && v !== s.const) errs.push(`${path}: expected ${JSON.stringify(s.const)}`);
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} not in ${s.enum.join(', ')}`);
  if (s.type) {
    const types = [s.type].flat();
    const t = v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
    if (!types.some((x: string) => x === t || (x === 'number' && t === 'integer'))) { errs.push(`${path}: ${t} is not ${types.join('|')}`); return; }
  }
  if (s.pattern && typeof v === 'string' && !new RegExp(s.pattern).test(v)) errs.push(`${path}: "${v}" does not match ${s.pattern}`);
  if (Array.isArray(v) && s.items) v.forEach((x, i) => check(x, s.items, `${path}[${i}]`, errs));
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const r of s.required ?? []) if (!(r in (v as S))) errs.push(`${path}: missing ${r}`);
    for (const [k, x] of Object.entries(v as S)) {
      if (s.properties?.[k]) check(x, s.properties[k], `${path}.${k}`, errs);
      else if (s.additionalProperties === false) errs.push(`${path}: unexpected property ${k}`);
    }
  }
}

const files = [
  ...['quotation', 'stale-cache', 'inventory', 'messy-report', 'hard', 'crosswriter'].map((f) => `../research/poc/fixtures/${f}.xlsx`),
  './fixtures/vietnamese-1904.xlsx', './fixtures/macro.xlsm',
];
for (const f of files) {
  test(`profile matches the schema: ${f.split('/').pop()}`, () => {
    for (const samples of [false, true]) {
      const errs: string[] = [];
      check(JSON.parse(JSON.stringify(inspect(fileURLToPath(new URL(f, import.meta.url)), { samples }))), schema, '$', errs);
      assert.deepEqual(errs, []);
    }
  });
}
