# P0 proof of concept: results

Run on 2026-12-01, Windows 11, Intel i9-11950H (16 threads, 64 GB), Node v24.15.0, Docker 29.9.2 for the Python tools. Reproduce: [`research/poc/`](../../research/poc/README.md). Raw output: `research/poc/out/*.json`.

## Fixtures

Seven synthetic workbooks. Gold values are computed from the business meaning in plain arithmetic, never by an engine under test.

| Fixture | Written by | What it tests | Gold cells |
| --- | --- | --- | --- |
| quotation | ExcelJS | `VLOOKUP` on whole columns, `IFERROR`, `ROUND`, `SUMIFS`, list + range validation, hidden price sheet, a missing item code, text codes with leading zeros | 22 |
| stale-cache | ExcelJS | quotation with every cached result poisoned: an engine that returns them is not recalculating | 22 |
| inventory | ExcelJS | Excel Table, dates, `SUMIFS`, `MAXIFS`, `COUNTIFS` | 17 |
| messy-report | ExcelJS | merged title, two-row header, `SUBTOTAL` row, blank separator, three blocks on one sheet, `AVERAGEIFS` | 20 |
| hard | ExcelJS | defined name, `XLOOKUP`, `INDEX/MATCH`, `SUMPRODUCT` on a boolean array, `EOMONTH`, `TEXT`, `IFS`, `INDIRECT`, `OFFSET`, a circular pair, an external reference | 12 + 3 flags |
| large | ExcelJS | 20,000 formula rows + one total | 22 sampled |
| crosswriter | openpyxl 3.1.5 | table, merged title, validation, hidden sheet, defined name; **no cached values** | 9 |

## Recalculation: gold cells matched

| Engine | quotation | stale-cache | inventory | messy-report | hard | large | crosswriter | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cached values only (ExcelJS) | 19/22 | 0/22 | 11/17 | 19/20 | 12/12 | 22/22 | crash | 83/115 |
| Formualizer 0.16.0 | 22/22 | 22/22 | 17/17 | 20/20 | **aborts** | 22/22 | 9/9 | 112/112 + 1 abort |
| Formualizer + inspect step | 22/22 | 22/22 | 17/17 | 20/20 | 12/12 | 22/22 | 9/9 | **124/124** |
| IronCalc 0.9.1 | 22/22 | 22/22 | 17/17 | 20/20 | 12/12 | 22/22 | 9/9 | **124/124** |
| HyperFormula 3.5.0 (fed by ExcelJS) | 22/22 | 22/22 | 17/17 | 18/20 | 10/12 | 22/22 | crash | 111/115 |
| fast-formula-parser 1.0.19 (fed by ExcelJS) | 19/22 | 19/22 | 0/17 | 11/20 | 5/12 | 21/22 | crash | 75/115 |

"crash" = the ExcelJS loader that feeds that engine throws on the openpyxl-written table (see readers).

Flags on `hard`: IronCalc returns `#CIRC!` for the cycle and `#REF!` for the external reference, per cell. HyperFormula returns `#CYCLE!` / `#REF!`. Formualizer stops the **whole** `evaluateAll()` with `#NAME?` on the unresolved external reference; with the inspect step excluding that one cell first, everything else is exact and the cycle is `#CIRC!`.

No real engine returned a single poisoned cached value (`stale-cache`). The cached-values-only path matched 0/22 there, and also missed every cache equal to 0 or empty, because the ExcelJS **reader** returns no result for a saved 0 or empty value (the files contain `<v>0</v>`; SheetJS reads them correctly). Correction made in P2: the first version of this page blamed the writer. Cached values remain an observation, not an oracle.

### Time and memory (median of 3 runs, one process per run)

| Engine | quotation load / eval | large (20,000 rows) load / eval | large RSS delta |
| --- | --- | --- | --- |
| Formualizer | 209 / 152 ms | 643 / 483 ms | +57 MB |
| IronCalc | 13 / **2,671 ms** | 1,080 / 109 ms | +11 MB |
| HyperFormula | 1,322 / 679 ms | 3,102 / 2,644 ms | +287 MB |
| fast-formula-parser | 1,053 / 184 ms | 2,058 / 1,461 ms | +306 MB |

### Whole-column lookups decide the engine

IronCalc's slow quotation run comes from `VLOOKUP(…, Items!A:C, …)`. Isolated (`research/poc/src/bench-whole-column.mjs`, 200-row price list):

| Lookups | IronCalc, `A:C` | Formualizer, `A:C` | IronCalc, `A1:C200` | Formualizer, `A1:C200` |
| --- | --- | --- | --- | --- |
| 10 | 4,769 ms | 217 ms | 2 ms | 4 ms |
| 100 | 37,809 ms | 13 ms | 8 ms | 3 ms |
| 1,000 | 258,513 ms (separate run) | 39 ms | 176 ms | 30 ms |

All answers correct. Whole-column references are normal in business workbooks, so IronCalc cannot be the primary engine; it stays useful as an independent check on bounded ranges.

### Failures seen in the rejected engines

- fast-formula-parser: `SUMIFS`, `MAXIFS`, `SUBTOTAL`, `AVERAGEIFS`, `XLOOKUP`, `MATCH`, `INDIRECT`, `OFFSET` not implemented; no dependency graph (we had to write recursion and cycle detection).
- HyperFormula: `SUMPRODUCT((range="G1")*range)` → `#VALUE!`; `INDIRECT` → `#NAME?`; `AVERAGEIFS` with two criteria returned 0 instead of 12.5 and 7.25; bare `TRUE` / `FALSE` must be rewritten as `TRUE()` / `FALSE()`; text `00123` silently becomes the number 123 unless prefixed with `'`. GPL-3.0.

## Structure: what each reader exposes

| Reader | sheets | hidden | formulas | validations | merged | defined names | tables |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ExcelJS 4.4.0 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5, **crashes on the 6th** |
| SheetJS CE 0.20.3 | 6/6 | 6/6 | 6/6 (needs `sheetStubs`) | not exposed | 6/6 | 6/6 | not exposed |
| Formualizer | 6/6 | not exposed | not exposed | not exposed | not exposed | 6/6 | not loaded from files |
| IronCalc | 6/6 | 6/6 | 6/6 | not exposed | not exposed | 6/6 | not exposed |
| openpyxl 3.1.5 (Docker) | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |

- ExcelJS reads its own files perfectly and throws `Cannot read properties of undefined (reading 'name')` on a table written by openpyxl. Its last commit is 2025-01-21. A reader that crashes on another writer's tables cannot be the front door.
- SheetJS silently drops formula cells that have no cached value unless `sheetStubs: true`; with it, 9/9 formulas are found in the cache-less file.
- Text codes with leading zeros (`00123`) survive in every reader.

## Lineage and audit (Python tools, read-only, in Docker)

| Tool | quotation | hard | messy-report |
| --- | --- | --- | --- |
| LinExcel 1.21.1 | 22 formulas, 3 formula families (C, E, F: correct), 2 tables (Lines, Items) | external workbook 1, cycle reported as not converged | 6 families, **3 table regions (matches gold)** |
| spreadsheet-auditor 0.4.0 | `IFERROR_MASK` on the price lookup, `LITERAL_CONSTANT` on the hard-coded VAT (both gold risks) + hidden-structure input, literal 15 days | `CIRCULAR_REFERENCE` High, `VOLATILE_FUNCTION` ×2 (INDIRECT, OFFSET), `BROKEN_REFERENCE` external | `IFERROR_MASK` on `AVERAGEIFS`, literal in the grade rule |

Both found every risk the gold labels name, with no false alarm we could not explain (the literals they flag are real constants a business user should confirm). LinExcel ≈ 0.8 s per small file including Python start. Formualizer itself exposes `precedents`, `dependents` and `trace`: on `Quote!C10` it returned the two `SUMIFS` ranges and `B3`.

## Not covered yet

Dynamic arrays and spills, structured references (`tblIn[Qty]`), 1904 date system, `.xlsm` / VBA presence, real external-link parts, files from real Excel / LibreOffice (all fixtures here come from two libraries), workbooks above ~1 MB, Vietnamese text in formulas. These go into the P1 / P2 fixture set.
