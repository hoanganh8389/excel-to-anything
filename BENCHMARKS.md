# Benchmarks

**Not measured yet.** "Start with 90% done" is a design target for foundation reuse, not a measured result.

## Plan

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
