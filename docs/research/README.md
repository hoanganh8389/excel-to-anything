# P0 research: reuse before we write

Status: **in progress**. Nothing below is a dependency yet. Each candidate is decided `reuse / wrap / learn / reject` after reading its source and license at a pinned commit and running it on the same synthetic fixtures.

Files to produce in this folder: `landscape.md`, `reuse-matrix.md`, `license-audit.md`, `poc-results.md`, `opensilk-capability-map.md`, and `kit-lock.json` at the repository root.

## Candidates (from the implementation brief, unverified)

| Need | Candidates to evaluate |
| --- | --- |
| Lineage, formula families, cell graph | LinExcel, Excel Lineage, excel-parser / ks-xlsx-parser |
| Parse and recalculate | Formualizer, HyperFormula (GPLv3 / commercial: license check first), fast-formula-parser, IronCalc, Pycel, xlcalculator, LibreOffice headless |
| Read workbooks | ExcelJS, openpyxl, SheetJS CE |
| Workbook → app ideas, agent tool surface | Sheetsmith, agent-spreadsheet |
| Audit formulas | spreadsheet-auditor |
| Verification method (record, diff, gate, replay) | Rust Anything, REA |
| Macros (static only, later) | oletools |
| Data quality | Frictionless |
| Benchmarks and corpora | xlsx-corpus-bench, GRID spreadsheet-benchmark, SpreadsheetBench, Microsoft Auto-Formula (license and data rights first) |

Links and what to look for in each: [implementation brief §2](../implementation-brief.md).

## PoC gate

3–5 synthetic workbooks (several sheets, tables, formulas, validations, one with a stale cache). At least two extraction paths and two evaluators where possible. Measure: structural extraction accuracy, formula coverage, parity, time, memory, context size. Pick the fewest dependencies that pass, write an ADR, and prefer TypeScript orchestration like Clone Everything; a Python / Rust subprocess or WASM is fine if the PoC shows it is better.
