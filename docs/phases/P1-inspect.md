# P1: inspect (read-only workbook profile)

Status: **done** 2026-12-01. ADR-0001 and ADR-0002 accepted by the owner the same day.

## Delivered

| Piece | File |
| --- | --- |
| Safe loader: one read, SHA-256, file-type check, ZIP central-directory limits before any inflate (size, entries, expanded bytes, ratio, encrypted entries, unsafe names) | `src/workbook/zip.ts`, `src/workbook/load.ts` |
| OOXML scan: sheet visibility, validations, Excel tables, defined names, external links, macros, connections / Power Query, pivots, charts, spills (`cm` cells), array and data-table formulas, 1904 dates, manual calc | `src/workbook/ooxml.ts` |
| Regions: blocks per sheet (table / form / title / cells), captions, multi-row headers named through merged parents, total rows (`Total`, `Tổng cộng`, `SUBTOTAL`), column type, null rate, distinct ratio, leading-zero codes, candidate keys, references (lookup formulas first, shared values second) | `src/profiling/regions.ts`, `src/inspect.ts` |
| Formula families in R1C1, categories, flags (volatile, dynamic reference, external reference, literal constant, error masking) | `src/formulas/families.ts` |
| CLI `inspect` (summary or `--json`) and `profile` (`manifest.json` + `workbook-profile.json`), exit codes 0 / 2 / 3, `--samples` off by default | `cli.ts` |
| Schema of the profile | `contracts/workbook-profile.schema.json` |
| Zero-dependency build to `dist/` so `npx` works (Node will not strip types inside `node_modules`) | `scripts/build.mjs` |

Runtime dependency: SheetJS CE 0.20.3 only. Formualizer joins in P2 when recalculation starts.

## Gate

| Requirement (brief §9, P1) | Evidence |
| --- | --- |
| One and several tables per sheet, difficult headers | `messy-report`: title, 2-row merged header, total row, caption, two side-by-side tables (test "messy sheet") |
| Hidden sheet | `quotation` (Items), `crosswriter` (Params): `RISK-HIDDEN-SHEET` |
| Broken / unsupported files | truncated ZIP, legacy `.xls` / password container, ZIP without workbook, non-ZIP, size / entry limits: refused with a code, exit 3 |
| Dates and identifiers | 1904 workbook, date column typed `date`, `0012`-style codes kept, Vietnamese headers, "Số lượng" not taken for a key |
| Source hash unchanged | test "the workbook is never changed" (hash and mtime before / after) |
| Three writers | ExcelJS, openpyxl and SheetJS fixtures all profiled; structure equals the gold labels on all five P0 fixtures |
| No data leak by default | test "no cell values leave the profile unless samples are asked for" |

Commands: `npm test` (25 tests, all pass), `npm run build`, `npm pack` + install + `npx excel-to-anything inspect …` checked on Windows. Timing: 20,000 formula rows profiled in about 1 s (i9-11950H).

## Known gaps → next phases

- Unknown / user-defined functions are not flagged yet: Formualizer's `listFunctions()` only lists registered custom functions. P2 detects them by recalculating each family (`#NAME?`).
- Monthly repeated blocks and report-vs-source sheet classification: heuristics only (`form`, `cells`). P2.
- Structured references (`tblIn[Qty]`), spills, files saved by real Excel / LibreOffice: fixtures still to add.
- Conditional formats and comments are not read.
- `npx github:…` builds on install (`prepare`); an npm / JSR release comes with P7.
