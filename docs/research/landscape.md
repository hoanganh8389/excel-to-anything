# Landscape (P0)

Every project from the implementation brief, read on 2026-12-01. "Ran" = executed on our fixtures. Decisions: [reuse-matrix](reuse-matrix.md).

| Project | Pinned commit | Lang | Last push | License | What it is | Ran |
| --- | --- | --- | --- | --- | --- | --- |
| [Formualizer](https://github.com/PSU3D0/formualizer) | `c4e9e7db05b8` | Rust → WASM / Python | 2026-12-01 | MIT OR Apache-2.0 | calculation engine, dependency graph, precedents / dependents, SheetPort | yes |
| [IronCalc](https://github.com/ironcalc/IronCalc) | `ee4aceaa7cf9` | Rust → Node addon | 2026-12-01 | MIT OR Apache-2.0 | spreadsheet engine, reads / writes xlsx | yes |
| [HyperFormula](https://github.com/handsontable/hyperformula) | `187dfa1660fa` | TypeScript | 2026-12-01 | GPL-3.0 or commercial | calculation engine, no xlsx reader | yes |
| [fast-formula-parser](https://github.com/LesterLyu/fast-formula-parser) | `ed38a50f759c` | JavaScript | 2025-09-10 | MIT | parser + evaluator, no graph, no xlsx | yes |
| [ExcelJS](https://github.com/exceljs/exceljs) | `5bed18b45e82` | JavaScript | 2025-01-21 | MIT | read / write xlsx | yes |
| [SheetJS CE](https://docs.sheetjs.com/) | `3f44ddd99c70` | JavaScript | CDN 0.20.3 | Apache-2.0 | read / write many formats | yes |
| [openpyxl](https://openpyxl.readthedocs.io/) | PyPI 3.1.5 | Python | — | MIT | read / write xlsx, full structure | yes (Docker) |
| [LinExcel](https://github.com/auspect/linexcel) | `467740698507` | Python (on Formualizer) | 2026-11-30 | MIT + bundled permissive | lineage graph, formula families, tables, web viewer, optional AI docs | yes (Docker) |
| [spreadsheet-auditor](https://github.com/petehottelet/spreadsheet-auditor) | `9930ae779c68` | Python | 2026-10-05 | MIT | formula risk audit, JSON / SARIF / HTML | yes (Docker) |
| [agent-spreadsheet](https://github.com/PSU3D0/agent-spreadsheet) | `91c50571c67e` | Rust | 2026-11-29 | Apache-2.0 | CLI + MCP tools for agents on Formualizer | no |
| [Sheetsmith](https://github.com/arkulinskis/sheetsmith) | `bb2f45112da7` | JavaScript | 2026-11-27 | none found | workbook → web app | no (learn only) |
| [knowledgestack/excel-parser](https://github.com/knowledgestack/excel-parser) | `e513763cc359` | Python | 2026-09-02 | MIT | table / header detection, context packs | no (P2) |
| [ks-xlsx-parser](https://github.com/Daerkle/ks-xlsx-parser) | `f8dfde6605f9` | — | 2026-04-18 | MIT | same family, on PyPI 0.2.1 | no (P2) |
| [Excel Lineage](https://github.com/simonhylau/excel-lineage) | `ffd5fd7f26c4` | Python | 2026-08-21 | none found | backward slice from an output | no (learn only) |
| [Rust Anything](https://github.com/erkamyaman/rust-anything) | `63d9199d0571` | Rust | 2026-12-01 | Apache-2.0 | record / diff / gate / replay method | no (learn) |
| [REA](https://github.com/morluto/rea) | `6d2404983fbc` | TypeScript | 2026-12-01 | MIT | skill + CLI + evidence distribution | no (learn) |
| [pycel](https://github.com/dgorissen/pycel) | `bc0ccf464e9f` | Python | 2026-11-30 | GPL-3.0 | evaluator | no (license) |
| [formulas](https://github.com/vinci1it2000/formulas) | `0b14f8f61fcc` | Python | 2026-08-07 | EUPL-1.1 | evaluator | no (license) |
| [xlcalculator](https://github.com/bradbase/xlcalculator) | `0a187c97f017` | Python | 2026-04-13 | MIT (parts other) | evaluator | no |
| [oletools](https://github.com/decalage2/oletools) | `ec10260989db` | Python | 2026-02-14 | BSD-2-Clause | static VBA / OLE analysis | no (P8) |
| [xlsx-corpus-bench](https://github.com/witanlabs/xlsx-corpus-bench) | `e4198c6e2629` | Python | 2026-06-12 | Apache-2.0 | cached vs recalculated benchmark | no (method) |
| [GRID spreadsheet-benchmark](https://github.com/GRID-is/spreadsheet-benchmark) | `7b6278e39e38` | TypeScript | 2026-11-11 | Apache-2.0 | engine comparison, poisoned caches | no (method) |
| [SpreadsheetBench](https://github.com/RUCKBReasoning/SpreadsheetBench) | `49b73a94775f` | Python | 2026-03-12 | CC BY-SA 4.0 | task benchmark | no |
| [Microsoft Auto-Formula](https://github.com/microsoft/Auto-Formula) | `230a27c9e767` | — | archived | MIT | formula recommendation research | no |

Not reachable as named in the brief: LibreOffice headless was not installed on the PoC machine (planned as a third oracle in P2, in a container). `Frictionless` not evaluated: no need found yet.
