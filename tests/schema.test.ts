// Every profile the CLI writes must match contracts/workbook-profile.schema.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { inspect } from '../mod.ts';

import { validate } from './helpers.ts';

const files = [
  ...['quotation', 'stale-cache', 'inventory', 'messy-report', 'hard', 'crosswriter'].map((f) => `../research/poc/fixtures/${f}.xlsx`),
  './fixtures/vietnamese-1904.xlsx', './fixtures/macro.xlsm',
];
for (const f of files) {
  test(`profile matches the schema: ${f.split('/').pop()}`, () => {
    for (const samples of [false, true]) {
      assert.deepEqual(validate('workbook-profile.schema.json', inspect(fileURLToPath(new URL(f, import.meta.url)), { samples })), []);
    }
  });
}
