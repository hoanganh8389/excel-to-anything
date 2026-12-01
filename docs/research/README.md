# P0 research: reuse before we write

Status: **PoC done, ADR proposed** (2026-12-01). Waiting for the owner's approval of [ADR-0001](../adr/ADR-0001-reader-and-evaluator.md) and [ADR-0002](../adr/ADR-0002-runtime.md) before P1 code.

| File | What |
| --- | --- |
| [landscape.md](landscape.md) | every candidate looked at, pinned commit, what it is |
| [license-audit.md](license-audit.md) | license at the pinned commit, ship or not |
| [poc-results.md](poc-results.md) | measured on seven synthetic workbooks |
| [reuse-matrix.md](reuse-matrix.md) | reuse / wrap / learn / reject, with the reason |
| [opensilk-capability-map.md](opensilk-capability-map.md) | what the OpenSilk kits really have, by status |
| [`kit-lock.json`](../../kit-lock.json) | versions we checked against |
| [`research/poc/`](../../research/poc/README.md) | code to reproduce every number |

## Summary

- **Formualizer** recalculates every gold cell (124/124) once the inspect step excludes formulas that read other workbooks, and does 1,000 whole-column lookups in 39 ms. It also gives precedents and dependents. Primary engine.
- **IronCalc** is also 124/124 but takes 258 s for 1,000 whole-column lookups. Optional second oracle on bounded ranges.
- **SheetJS CE** reads cells, formulas, merges, names and hidden sheets from both writers; validations and tables need a small own OOXML scan.
- **ExcelJS** crashes on a table written by openpyxl; **HyperFormula** is GPL-3.0 with 4 wrong answers; **fast-formula-parser** misses the `SUMIFS` family.
- **spreadsheet-auditor** and **LinExcel** found every risk and every table region in the fixtures: their rules and family grouping are worth porting.
- Cached values are not an oracle: 0/22 on the poisoned file, and the ExcelJS reader drops saved values equal to 0 or empty (the files do contain them; corrected in P2).
