# Changelog

## Unreleased

- Skill: the pinned AgentLess commit is now v0.1.1 (`94f4d4b`), which adds how to read business rules written as Silk Threads. The normal workflow is unchanged. <!-- [2026-12-15 04:14 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-06 -->
- Skill: when the user wants something other than an app from the workbook, choose the route with [AgentLess](https://github.com/hoanganh8389/agentless-skill) (pinned commit, `v0.1.0-experimental.3`). The normal workflow is unchanged and reads nothing extra. <!-- [2026-12-12 11:05 PM Johnny Chu - Chu Hoàng Anh] AGENTLESS-PILOT -->
- P7: `scripts/fresh-install-check.sh` (clone, install, tests, the CLI through npx from GitHub, skill install, optional real back ends); `benchmarks/run.ts` with measured results for the deterministic steps.

## 0.2.0 — 2026-12-01

First release with the CLI: `inspect`, `profile`, `extract`, `draft` (and `--routing`), `check`, `spec`, `migrate`, `verify`. Entries below, newest first.

- P6c: field types `phone` / `email`, table `identity` rules (duplicates kept once, look-alikes to review, a name never identifies or merges), `bodyTemplate` for API targets; `examples/crm` (routes to crm-kit). Writing contacts to open-cake is **blocked**: `cake.contact.resolve` answers 501 on the server. Fixed: `extract` crashed on a table with a status column (since P6a); a sheet of text data lost its first rows to the header. 60 tests.
- P6b: `examples/shop/ledger`: the shop workbook's sales as `sale` documents through the open-ketoan ledger intake (item master sync, dry-run, Idempotency-Key per document version, accountant posting at ACC14, cash per day vs the workbook). Tested on a disposable open-ketoan: failure, retry, duplicate, version conflict; `bizcity event check` PASS. Finding reported: the ledger creates unknown items from documents.
- P6a: `draft --routing routing-plan.json` splits one workbook into several apps (one business document each, `Integrations` per app, `apps/connect.json` from Clone Everything's `connect`); a rule reading another app's table without consuming its event is refused. Approved `deviations` in migration plans, counted by `verify` with their decision. Example `examples/shop` (3 apps). Schema `routing-plan`. 53 tests.
- P5 `migrate` / `verify`: migration plans (`excel_to_anything_migration_plan@1`: rows / form tables, typed fields, checks with rule ids, references, parent-child, API targets, observe entries), staging with reasons and reconciliation (rows and decimal sums), `--apply` through the app's API with one Idempotency-Key per row (a rerun replays), and parity against the recalculated workbook with a full denominator and `VERIFIED` / `PARTIAL` / `BLOCKED`. Schemas `migration-plan`, `reconciliation`, `parity-report`. The quotation app now uses them (its own importer is gone). 48 root tests, 15 app tests.
- P4 first vertical slice: `examples/quotation/app`, the quotation workbook as an app on the OpenSilk core through opensilk-agent-kit (open-silk v0.7.0): rules with exact decimals and Excel rounding, core actions (idempotency, evidence, outbox), core sessions and app roles, tenant RLS, workflow, import from the workbook through the API with reconciliation and parity, restart test, reproduction script, build report with gaps. Tax out of scope by the owner's decision.
- P3 `draft` / `check` / `spec`: a Clone Everything business document drafted from the evidence (records, master data, reports, workflow from status lists, one rule per formula family with its EV id, one acceptance test per rule, out of scope), the gate (Clone Everything check + answered money / identity questions + provenance of every BR / AT + unchanged workbook), and the BusinessSpec written by Clone Everything's pinned code with `traceability.json`. Schema `traceability`. 42 tests.
- Clone Everything is a runtime dependency pinned to commit 9df7aa9 (installable from GitHub since clone-everything#5).
- P2 `extract`: recalculation with Formualizer, rules written in column names, inputs from the dependency trace, saved vs recalculated values (stale caches caught), circular / unknown-function / external findings, `business-context.json` and draft `questions.md` ordered by impact. Schemas `excel-evidence`, `business-context`. 35 tests.
- Corrected a P0 finding: the ExcelJS reader, not the writer, drops saved values equal to 0 or empty.
- P1 `inspect` / `profile`: read-only workbook profile (safe loader with ZIP limits, OOXML scan, regions and headers, column profiles, keys and references, formula families, unsupported and risk findings), schema `contracts/workbook-profile.schema.json`, 25 tests. Runtime dependency: SheetJS CE only.
- ADR-0001 and ADR-0002 accepted.
- P0 research: 24 projects reviewed, 9 run on seven synthetic workbooks with gold values (docs/research/). Formualizer + inspect step and IronCalc 124/124; ExcelJS crashes on other writers' tables; IronCalc needs 258 s for 1,000 whole-column lookups.
- ADR-0001 (reader and evaluator) and ADR-0002 (runtime) proposed. kit-lock.json pins Clone Everything 0.2.0 and the four kits.

## 0.1.0 — 2026-12-01

- Agent Skill `excel-to-anything`: read-only inspection, cell-level evidence, business document and questions, hand-off to Clone Everything, migration dry-run and parity rules.
- Worked example `examples/quotation`: synthetic workbook, evidence, answered questions, business document (`clone-everything check`: READY).
- Implementation brief, research plan (P0), benchmark plan.
- Planned, not shipped: the deterministic `excel-to-anything` CLI.
