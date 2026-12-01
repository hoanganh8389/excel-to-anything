# P6b: a sales workbook into a real ledger

Status: **done** 2026-12-01.

## What runs

`examples/shop/ledger/post-sales.ts`: `shop.xlsx` → `stage` (excel-to-anything, plan `examples/shop/ledger/migration-plan.json`) → products to the ledger's item master (`PUT /api/v1/products`) → one `sale` document per invoice (`bizcity_ledger_intake@1`) → dry-run → `POST /api/v1/documents/submit` with `Idempotency-Key: <docKey>@v<version>` → `pending` at ACC14 → the accountant posts (`POST /api/v1/documents/post`) → entries built by open-ketoan's Kernel → cash per day compared with the workbook.

Against a disposable open-ketoan (image `ketoan-api:latest`, its own Postgres and network, port 55480): 3 documents posted, cash 450,000 and 270,000 per day equal to the workbook's `Cash` sheet; `npx bizcity event check` → **PASS** (L5 dry-run: debit 900,000 = credit 900,000).

## Gate (brief §9, P6)

| Requirement | Evidence (`examples/shop/ledger/test/ledger.test.ts`) |
| --- | --- |
| Real capability map | kits' own `plan` (P6a): ledger-intake and posting-rules available in accounting-kit and erp-kit |
| A transaction case connected to the ledger | 3 sale documents posted through the intake; entries by the Kernel; the app writes no account, tax rate or cost |
| Failure | wrong key → 401, wrong total → `VALIDATION_ERROR` `IN-SUM-005`; nothing stored |
| Retry | after the failures, the correct call stores the document once |
| Duplicate | same key → first answer replayed; same docKey + version → `unchanged`; one document each |
| Versions | version 2 accepted; version 1 afterwards → 409 |
| Parity | cash per day = workbook `Cash[Cash received]` (rule EV-006) on posted documents |

## Findings

- **Unknown item codes are created by the ledger.** A document with item `0999` (not in the catalog) was accepted, the item created, the document posted. open-ketoan `AGENTS.md` forbids creating items from documents (pre-check `IN-ITEM-*`); `docs/api/09-danh-muc.md` describes auto-creation. Reported to the owner; excel-to-anything rejects unknown codes at staging, so it does not rely on either.
- The demo tenant has no accounting profile for the document date (`IN-CFG-001` warning). Declaring it is the chief accountant's job.

## Gaps

- Purchases (`inventory.receipt.posted` → purchase documents) and stock costs are not sent yet; the Kernel owns costing.
- The events between Shop Sales and Shop Accounting are not run through an outbox / inbox here: the script reads the workbook directly. Wiring the two apps by events needs the sync capability (partial in the kits).
- Tax code, unit, branch and payment method are synthetic decisions (`decisions.json`).
