# P5: migration and parity (`migrate`, `verify`)

Status: **done** 2026-12-01.

## Delivered

| Piece | File |
| --- | --- |
| Migration plan format: tables from rows (header row) or from a form (cells), typed fields (text, code, decimal, integer, date, bool), required, default, checks with rule ids, references to earlier tables, parent-child, API target per table (batch or per row, body fields, source-ref field, id path, token), `observe` entries to read computed values back | `src/migration/stage.ts`, `contracts/migration-plan.schema.json` |
| Staging: every source row accepted or rejected with a reason (and the rule id when a check fails); blank rows skipped; duplicate keys rejected; per table source = accepted + rejected; per decimal column source sum = accepted + rejected (`sum: false` for rates) | `src/migration/stage.ts`, `contracts/reconciliation.schema.json` |
| Apply through the app's API: plan order, parents before children, one `Idempotency-Key` per workbook row (`xlsx-<sha12>-<sheet>-<row>`) or batch, the source ref stored by the app, stop at the first failure, apply log | `src/migration/apply.ts` |
| Parity: scope = the rules of the confirmed document (`traceability.json`); oracle = the workbook recalculated by the engine; every output cell counted (passed / failed / excluded with the rejection reason / unchecked); money exact, other numbers 1e-9, Excel serial vs ISO dates; `VERIFIED` / `PARTIAL` / `BLOCKED` | `src/verification/parity.ts`, `contracts/parity-report.schema.json` |
| CLI `migrate <run> --plan --source [--apply --api --token name=T]`, `verify <run> --plan --source --api [--token] [--json]`; exit 4 when not balanced, a call failed, or not VERIFIED | `cli.ts` |
| The quotation app uses the generic commands; its own importer is removed | `examples/quotation/app/migration-plan.json`, `test/app.test.ts` |

## Gate (brief §9, P5)

| Requirement | Evidence |
| --- | --- |
| Accepted / rejected reconciliation | `tests/migrate.test.ts` "stage …": price items 3 / 0, quotations 1 / 0, lines 3 / 3 = 6 source rows; unit-price sum 2,185,000 = accepted + rejected; qty 21 = 9 + 12; every rejection with its reason |
| Rerun without duplicates | "apply …": 7 rows in 5 calls, the rerun replays all 7, still one quotation with 3 lines; on the real app: `apply-log.json` replayed = sent, row counts unchanged |
| Mismatch blocks | "verify …": one amount off by one → `BLOCKED` with `Lines!F3: workbook 1620000, app "1620001.00"` and the total failing too; on the real app the same after one `UPDATE` |
| Unsupported / unchecked blocks | a money output with no `observe` entry → `BLOCKED`; a text output → `PARTIAL`; no migration → `BLOCKED`; another workbook → `migrate` refuses (exit 4) |
| Denominator | inScope 20 = passed 11 + failed 0 + excluded 9 + unchecked 0 on the example |

Tests: 48 root (6 new), 15 app (the import test now runs `migrate` + `verify` on Postgres, VERIFIED then BLOCKED after tampering).

## Known gaps → next phases

- An *approved deviation* (the app intentionally differs from Excel on a cell, e.g. BR-6) has no field in the plan yet; on the example those rows are rejected at migration instead. Add `deviations` with the decision id before the next workbook needs it.
- Workflow states other than the initial one are not imported (the quotation plan accepts drafts only, by a check).
- `observe` reads one GET per record; large workbooks will want a list endpoint and paging.
- A second oracle (IronCalc on bounded ranges) is still not wired into `verify`.
