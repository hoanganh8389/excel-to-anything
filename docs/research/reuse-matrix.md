# Reuse matrix (P0)

Decision per candidate: **reuse** (dependency as is), **wrap** (behind our adapter, swappable), **learn** (read, copy no code), **reject**. Evidence: [poc-results](poc-results.md), licenses: [license-audit](license-audit.md).

| Need | Candidate | Decision | Why |
| --- | --- | --- | --- |
| Recalculate formulas | Formualizer 0.16.0 (WASM) | **wrap** (primary) | 124/124 with the inspect step; whole-column lookups 1,000 in 39 ms; no native build; MIT/Apache |
| Second, independent oracle | IronCalc 0.9.1 | **wrap** (optional) | 124/124 and different code base, so agreement means something; unusable on whole-column lookups (258 s for 1,000), so only on bounded slices |
| Recalculate | HyperFormula 3.5.0 | reject | GPL-3.0; 4 wrong answers; type coercion of text codes |
| Recalculate | fast-formula-parser 1.0.19 | reject | 75/115; no `SUMIFS` family, no graph |
| Recalculate | pycel / formulas | reject (not run) | GPL-3.0 / EUPL; Formualizer covers the need |
| Cell grid, formulas, merges, names, hidden sheets | SheetJS CE 0.20.3 | **wrap** | 6/6 on everything it exposes, including the openpyxl file; Apache-2.0; official CDN build |
| Validations, Excel tables, external-link parts, VBA presence | own OOXML part scan | **write (small)** | no Node reader that survives other writers exposes them; these are a handful of XML parts read with size limits |
| Workbook reading | ExcelJS 4.4.0 | reject for runtime | crashes on another writer's tables; unmaintained since 2025-01; kept only as a research fixture writer |
| Workbook reading | openpyxl 3.1.5 | research cross-check | the only 7/7 reader, but Python; not worth a second runtime for users |
| Lineage, dependency graph | Formualizer `precedents` / `dependents` / `trace` | **reuse** | already in the engine we ship; no second graph |
| Formula families, table regions | LinExcel 1.21.1 | **learn** + optional adapter | correct families and regions on our fixtures; Python and itself built on Formualizer: reimplement families (R1C1 grouping) in TS, keep LinExcel as a cross-check |
| Formula audit | spreadsheet-auditor 0.4.0 | **wrap** (optional, container) + learn rule list | found every gold risk; MIT; rule ids map well to our evidence states. Port the few rules we need (IFERROR mask, literal constants, volatile, broken / external references, cycles) |
| Agent tool surface | agent-spreadsheet | learn | Rust MCP over Formualizer; our skill + CLI first, MCP later only if needed |
| Workbook → app ideas | Sheetsmith | learn only | no license file |
| Backward slice from an output | Excel Lineage | learn only | no license file; Formualizer `trace` does it |
| Verification method | Rust Anything, REA | learn | record → diff → gate; skill + CLI distribution |
| Benchmarks | xlsx-corpus-bench, GRID spreadsheet-benchmark | learn method | poisoned cache idea already used; corpus rights to check before any import |
| Business document → app | Clone Everything 0.2.0 | **reuse** | schemas and CLI as is (kit-lock) |
