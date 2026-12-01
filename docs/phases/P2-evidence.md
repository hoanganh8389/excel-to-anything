# P2: evidence and formulas (`extract`)

Status: **done** 2026-12-01.

## Delivered

| Piece | File |
| --- | --- |
| Recalculation adapter on Formualizer 0.16.0 (ADR-0001): cells the inspect step marks unsupported are cleared first; a second pass isolates any formula that still aborts; dates returned as Excel serials in the workbook's date system | `src/formulas/engine.ts` |
| Business names: a table cell is its column (`Lines[Qty]`, `[Qty]` on the same row), a value next to a label is that label (`Quote[Date]`), several tables on one sheet are told apart by caption or `Sheet#n`; formulas rewritten in these names | `src/evidence/names.ts` |
| Evidence: one entry per formula family (reads, R1C1, inputs from the engine's dependency trace, families it depends on, recalculated vs saved values), per validation, per reference between tables, per key; states observed / inferred / unsupported | `src/evidence/extract.ts` |
| Audit: profile findings plus `RISK-STALE-CACHE`, `RISK-CIRCULAR`, `UNS-UNKNOWN-FUNCTION`, `UNS-ENGINE-ABORT`, `RISK-LINEAGE-TRUNCATED` | same |
| Context pack (`business-context.json`) and a draft `questions.md` ordered money → identity → workflow → other, each pointing to evidence | same |
| CLI `extract <file> --out DIR` | `cli.ts` |
| Schemas | `contracts/excel-evidence.schema.json`, `contracts/business-context.schema.json` |

Runtime dependencies: SheetJS CE 0.20.3, Formualizer 0.16.0.

## Gate (brief §9, P2)

| Requirement | Evidence (test in `tests/extract.test.ts`) |
| --- | --- |
| Graph correct on fixtures | "rules read in column names, with their inputs and lineage": `Lines[Amount]` reads `[Qty]`, `[Unit price]`, `[Discount]`, `[Item code]` and the Items price list; header cells excluded; `Quote!C10` depends on the amount family |
| Unsupported correct | "unsupported parts are excluded and reported": the external reference is excluded and `unsupported`; the circular pair is `RISK-CIRCULAR`, not a stale value; `MYSCORE()` is `UNS-UNKNOWN-FUNCTION`; `INDIRECT` still recalculates |
| Cache-poison test | "poisoned saved values are caught in every formula family": 7 of 7 families flagged on `stale-cache.xlsx`, 0 on the clean file; a stale total (999 vs 350) caught in `udf-stale.xlsx` |
| Context smaller than raw, measured | "the context pack is smaller than the workbook": smaller on every fixture; 1,242 bytes for the 4.9 MB of XML of the 20,000-row workbook (ratio 0.00025) |
| Engine parity inside the product | "the shipped engine reproduces every gold value of the P0 fixtures": 115 gold cells across six workbooks |
| No data leak | "no cell values in evidence, audit, context or questions" |

Commands: `npm test` (35 tests, all pass); `npm pack` + install + `npx excel-to-anything extract …` checked on Windows. Timing: the 20,000-row workbook extracts in about 2 s (i9-11950H), all 20,000 recalculated values equal the saved ones.

## Corrections

P0 said the fixture writer omitted saved values equal to 0 or empty. The files do contain them (`<v>0</v>`); the ExcelJS **reader** drops them. `poc-results.md` and the research summary are corrected.

## Known gaps → next phases

- Questions are templates per finding; the agent still adds the ones only the user can answer (roles, approvals).
- Structured references (`tblIn[Qty]`), spills and files saved by real Excel are not in the fixtures yet.
- A second, independent oracle (IronCalc on bounded ranges) is not wired; agreement with the saved values is the only cross-check today.
- Evidence states move to `confirmed` / `rejected` by hand; P3 adds the bridge that writes `business-doc.md` and runs Clone Everything `check` / `spec`.
