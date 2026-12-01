// VLOOKUP over a whole column (Items!A:C) vs a bounded range, IronCalc vs Formualizer.
// Whole-column references are common in real workbooks. IronCalc runs are capped (MAX_IRONCALC) because
// they grow to minutes; pass MAX_IRONCALC=1000 to reproduce the 1,000-lookup figure.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import init, { Workbook } from 'formualizer';
const require = createRequire(import.meta.url);
const { Model } = require('@ironcalc/nodejs');
await init();
const MAX_IRONCALC = Number(process.env.MAX_IRONCALC ?? 100);
const rows = [];
for (const [label, rng] of [['whole column', 'Items!A:C'], ['bounded', 'Items!$A$1:$C$200']]) {
  for (const n of [10, 100, 1000]) {
    let ic = null, icVal = null;
    if (label === 'bounded' || n <= MAX_IRONCALC) {
      const m = new Model('w', 'en', 'UTC');
      m.addSheet('Items');
      for (let i = 1; i <= 200; i++) { m.setUserInput(1, i, 1, `K${i}`); m.setUserInput(1, i, 3, String(i * 10)); }
      for (let r = 1; r <= n; r++) { m.setUserInput(0, r, 1, `K${(r % 200) + 1}`); m.setUserInput(0, r, 2, `=VLOOKUP(A${r},${rng},3,FALSE)`); }
      const t = performance.now(); m.evaluate(); ic = Math.round(performance.now() - t); icVal = m.getCellValue(0, n, 2);
    }
    const wb = new Workbook();
    wb.addSheet('S'); wb.addSheet('Items');
    for (let i = 1; i <= 200; i++) { wb.setValue('Items', i, 1, `K${i}`); wb.setValue('Items', i, 3, i * 10); }
    for (let r = 1; r <= n; r++) { wb.setValue('S', r, 1, `K${(r % 200) + 1}`); wb.setFormula('S', r, 2, `=VLOOKUP(A${r},${rng},3,FALSE)`); }
    const t = performance.now(); wb.evaluateAll(); const fz = Math.round(performance.now() - t);
    const expect = (((n % 200) + 1) * 10);
    rows.push({ range: label, lookups: n, ironcalcMs: ic, formualizerMs: fz, correct: { ironcalc: icVal === null ? null : icVal === expect, formualizer: wb.sheet('S').getValue(n, 2) === expect } });
    console.log(rows.at(-1));
  }
}
writeFileSync(new URL('../out/whole-column.json', import.meta.url), JSON.stringify({ node: process.version, rows }, null, 2) + '\n');
