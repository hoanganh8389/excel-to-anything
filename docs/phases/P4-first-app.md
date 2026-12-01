# P4: first vertical slice, quotation workbook → app on agent-kit

Status: **done** 2026-12-01. Owner's decision: follow the brief, build on **opensilk-agent-kit**, tax out of scope for this slice (later through the accounting kit).

## Path taken

1. `excel-to-anything draft` on `research/poc/fixtures/quotation.xlsx`, the owner's answers (`examples/quotation/app/spec/make-spec.ts`), `check` READY, `spec` → Clone Everything routes to `opensilk-agent-kit`.
2. agent-kit `plan --need internal-tool` (reuse: module, actions-api, authz, web-shell; no blockers), `fetch` (open-silk v0.7.0 read-only in `.opensilk/`), `deps` (release tarballs), build, `verify` → ok.
3. App in `examples/quotation/app/`: rules in `src/domain.ts`, actions in `src/actions.ts`, migration `migrations/0001_quotation.sql`, server `src/server.ts`, import `src/import-workbook.ts`.

## Gate (brief §9, P4)

| Requirement | Evidence |
| --- | --- |
| Real CRUD on a real database | Postgres 16; core migrations + `0001_quotation.sql`; create / add line / send / win / lose / read / list over REST (`test/app.test.ts`) |
| Calculation | BR-1, BR-2, BR-7 with exact decimals and Excel rounding; every line amount and the total 5,289,750 equal the workbook (`test/domain.test.ts`, API test, import parity) |
| RBAC | core sessions (JWT, `users`, app roles `salesperson` / `sales_manager` → module permissions); salespeople see only their own quotations; another tenant sees nothing (core RLS) |
| Golden / acceptance tests | AT-1, AT-2, AT-5, AT-6, AT-7, AT-8 pass; BR-6 deviation from the workbook (refuse instead of price 0) is the owner's answer Q2 |
| Dry-run import | `import-workbook.ts` without `--apply` sends nothing; reconciliation accepted + rejected = source rows per table; parity on every imported amount and the total |
| No duplicates on replay | rerun of the import: every call replayed (`Idempotency-Key` per workbook row) |
| Restart | a second server process returns the same data |
| Reproduction script | `examples/quotation/app/scripts/reproduce.sh` |

Tests: 7 rule tests + 8 database tests, all pass; the root suite (42) still passes. `opensilk.mjs verify`: ok, open-silk pinned at `c99c03d`.

## Reused from the core (not written by the app)

`defineAction` / `mountActions` (REST, zod input, permission check, Idempotency-Key, dry-run, transaction), evidence records and receipts, event outbox, error envelope, JWT sessions and session revocation, users and app roles with module permissions, tenant row-level security, migration runner, ULIDs.

## Gaps (recorded in `spec/clone/build-report.json`)

- No server package in open-silk v0.7.0: the app wires Fastify itself (about 50 lines).
- Record-owner scope ("own quotations") is written in the app.
- Quotations use app tables, not the core document lifecycle (`business_documents`, workflow YAML).
- Price list is an app projection keyed by `item_id`; the customer is text until a partner master is connected.
- No screens (web-shell partial); REST only.
- Minutes and tokens were not measured for this build; the build report says `null`, not a guess.
