# ADR-0001: workbook reader and formula evaluator

Status: **proposed** (2026-12-01), waiting for the owner's approval before P1 code.

## Context

Excel to Anything must read `.xlsx` files it did not write, recalculate them without Excel, trace an output back to its inputs, and flag what it cannot handle, on Windows, macOS and Linux, from an `npx` install. P0 measured six engines and five readers on seven synthetic workbooks ([poc-results](../research/poc-results.md)).

## Decision

1. **Formualizer** (MIT OR Apache-2.0, WASM, pinned 0.16.0) is the recalculation and lineage engine, behind an adapter (`src/formulas/engine.ts`) that returns `supported | unsupported(reason)` per cell.
2. The **inspect step runs before recalculation** and excludes what Formualizer would abort on (formulas reading other workbooks, later: data tables, UDFs). Excluded cells are reported `unsupported`, never guessed. Rationale: one unresolved reference stops Formualizer's whole `evaluateAll()`.
3. **SheetJS CE** (Apache-2.0, 0.20.3 from the official CDN, `sheetStubs: true`) reads the cell grid, formulas, merges, defined names and sheet visibility.
4. A **small own scanner** reads the OOXML parts nobody else exposes reliably: data validations, Excel tables, external-link parts, `vbaProject.bin` presence, with limits on part size and count.
5. **IronCalc** (MIT OR Apache-2.0) is an optional second oracle for parity on **bounded** ranges. Two independent engines agreeing is the evidence the brief asks for; whole-column formulas are checked by Formualizer only and marked "single engine".
6. Rejected: HyperFormula (GPL-3.0, wrong answers), fast-formula-parser (coverage), ExcelJS as a runtime reader (crashes on other writers' tables, unmaintained). Python tools (openpyxl, LinExcel, spreadsheet-auditor) stay research cross-checks; their useful rules are reimplemented in TypeScript.

## Consequences

- One runtime (Node ≥ 22) for users; WASM means no compiler on install. IronCalc adds a native addon only when the user asks for the second oracle.
- We own two small pieces: the OOXML part scanner and formula-family grouping. Both are tested against openpyxl and LinExcel outputs on every fixture.
- Formualizer is young (0.x, frequent releases): pin the version, run the P0 fixture suite on every upgrade, keep the adapter thin so IronCalc can take over if needed.
- Not yet measured: spills, structured references, 1904 dates, files saved by real Excel. P1 adds these fixtures before claiming support.
