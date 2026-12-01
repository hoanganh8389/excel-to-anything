# Benchmarks

"Start with 90% done" is a design target for foundation reuse, **not a measured result**. What is measured today is the deterministic part of the tool; the agent comparison below is planned and **not measured**.

## Measured: the deterministic steps (2026-12-01)

`node benchmarks/run.ts --runs 5` on the synthetic workbooks with gold labels (`research/poc/fixtures`). Raw: [`benchmarks/results/2026-12-01.json`](benchmarks/results/2026-12-01.json). Windows 11, i9-11950H, Node 24.15; this run shared the machine with the fresh-install check, so times are an upper bound.

| Workbook | Formulas | Families / rules | Structure vs gold | Recalculation vs gold | Findings | Context pack vs workbook XML | inspect | extract |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| quotation | 22 | 7 | 7/7 | 22/22 | 5 | 4.2 KB / 8.0 KB | 11 ms | 35 ms |
| stale-cache (poisoned) | 22 | 7 | 7/7 | 22/22 | 12 (7 stale caches) | 5.5 KB / 7.9 KB | 11 ms | 25 ms |
| inventory | 17 | 5 | 7/7 | 17/17 | 0 | 2.8 KB / 7.4 KB | 10 ms | 20 ms |
| messy-report | 20 | 6 | 7/7 | 20/20 | 2 | 4.0 KB / 5.9 KB | 9 ms | 21 ms |
| hard | 15 | 15 | 7/7 | 12/12 | 8 | 4.3 KB / 6.3 KB | 9 ms | 29 ms |
| crosswriter (openpyxl) | 9 | 3 | 7/7 | 9/9 | 2 | 2.3 KB / 5.0 KB | 9 ms | 15 ms |
| large (20,000 rows) | 20,001 | 2 | 7/7 | 22/22 sampled | 1 | 1.3 KB / 4.9 MB | 1.6 s | 2.2 s |

End to end on the quotation app (P5): `verify` → VERIFIED, 20 outputs in scope = 11 passed + 9 excluded (rows rejected at migration, with the reason) + 0 failed. Shop sales into open-ketoan (P6b): cash per day equal to the workbook, `bizcity event check` PASS.

## Planned: the agent comparison (not measured)

Ten synthetic workbooks: quotation, asset, contract, expense, CRM, inventory, purchasing, retail sale / return, attendance, commission. Each ships with the workbook, a reviewed gold business document, the oracle values, the data mapping and the tests.

Two arms on the same workbook, model, budget and definition of done:

1. **Baseline**: a coding agent builds the app from the workbook with no framework.
2. **Excel to Anything**: this skill + Clone Everything + an OpenSilk kit.

Measured per run: total time including questions, migration and verification; input / output / cache tokens; cost; recovery precision and recall of tables, fields and rules against the gold labels; parity coverage with its denominator; acceptance tests passed; capabilities reused vs written.

## Rules

- Same inputs for both arms, several runs each, failures included, no cherry-picking.
- Scripts, seeds and configs published with the numbers.
- Capability reuse is not the same thing as a token or time saving; each is reported on its own.
- Results go to [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) using its methodology.
