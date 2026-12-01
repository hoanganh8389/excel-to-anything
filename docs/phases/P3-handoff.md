# P3: business document, questions and the gate (`draft`, `check`, `spec`)

Status: **done** 2026-12-01.

## Delivered

| Piece | File |
| --- | --- |
| `draft`: a Clone Everything business document from the evidence. Master data (a referenced table with no computed column whose name maps to a Core list: item, customer, supplier, partner, employee, branch, warehouse, unit), records (tables and label/value forms, `field (item)` for identifier columns), reports (a key plus computed columns only), workflow (list validation on a status column), one `BR-n` per formula family or validation citing its `EV-n`, one `AT-n` per rule, out of scope (unsupported evidence). What only a person knows stays `<to confirm: …>` | `src/handoff/draft.ts` |
| `traceability.json`: every drafted line → evidence → workbook ranges | `src/handoff/draft.ts`, `contracts/traceability.schema.json` |
| Gate: Clone Everything `checkDoc` + every money / identity question answered + every `BR-n` cites existing, supported, not-rejected evidence or says `(new requirement)` + every `AT-n` cites a rule of the document + workbook hash unchanged (`--source`) | `src/handoff/gate.ts` |
| `spec`: only through an open gate; Clone Everything's own `toSpec`, `acceptanceChecklist`, `buildReportSkeleton` write `.clone/`; the trace is rebuilt from the document as the person left it; cited evidence becomes `confirmed` | same |
| CLI `draft <file.xlsx | run folder> [--force]`, `check <run> [--source] [--json]`, `spec <run> [--source]`; exit 4 when the gate is closed | `cli.ts` |
| Clone Everything as a runtime dependency pinned to commit `9df7aa9` (clone-everything#5 made it installable and importable from GitHub) | `package.json`, `kit-lock.json` |

## Gate (brief §9, P3)

| Requirement | Evidence (`tests/handoff.test.ts`) |
| --- | --- |
| BusinessSpec validated by upstream | "gate open after the answers": `.clone/business-spec.json` and `build-report.json` pass Clone Everything's own JSON Schemas (with its cross-file `$ref`) |
| Every BR / AT has provenance | "every rule needs evidence or (new requirement); every test needs a real rule"; drafted rules all end with `(EV-n)`; `traceability.json` maps AT-7 → BR-7 → EV-007 → `Lines!F2:F7` |
| No build while critical decisions are missing | "gate: closed while placeholders or money / identity questions are open": exit 4 for `check` and `spec`, no `.clone/` written |
| Unsupported never becomes a rule | "summaries become reports, unsupported parts go out of scope"; a rule citing unsupported evidence closes the gate |
| Workbook unchanged | `--source` with another file → `E2A-SOURCE-CHANGED` |
| A person's edits are safe | `draft` on a run folder refuses to overwrite `business-doc.md` without `--force` |

`npm test`: 42 tests, all pass.

## What a person still does

Answer the purpose, roles and money / identity questions, correct what the workbook got wrong (e.g. a hard-coded 8% becomes "tax rate from the accounting settings", marked `(new requirement)`), then run `check` and `spec`. The quotation walk-through in the tests uses synthetic answers (`tests/answers.ts`).

## Known gaps → next phases

- Clone Everything routes the quotation example to the accounting kit because a rule mentions tax; P4 decides with the owner whether the first vertical slice keeps that route or moves tax to a later integration.
- Workflow states come in list order; transitions and guards are for the person to correct.
- Several apps from one workbook (`routing-plan.json`, `connect`) wait for P6.
