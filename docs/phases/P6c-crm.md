# P6c: a CRM workbook (identities, duplicates) — contact spine **BLOCKED** on the server

Status: **done on the Excel side, blocked on the CRM side** (2026-12-01). The brief says: if blocked, write the blocker instead of mocking it into done.

## Blocker

open-cake (`main` = `89cf459`, image `open-cake-api:0.1.0`) serves 9 catalog actions for real; the contact actions (`cake.contact.resolve`, `lookup`, `merge`, …) exist as specs only and answer **501 `CAPABILITY_MISSING` / `CAKE_NOT_ON_SERVER`** ("Màn này đang chạy bằng bộ giả lập"). `GET /api/v1/contacts` (list) works. Checked on a disposable open-cake (own Postgres and network, port 55490, dev login). `excel-to-anything migrate --apply` stops at the first contact with that error in `apply-log.json`.

crm-kit lists `contact-spine` as *partial*; for writing contacts it is not available yet. Unblocks when open-cake ships `cake.contact.resolve` on its server; the plan in `examples/crm/migration-plan.json` already sends its exact input (`identities[]`, `displayName`).

## Delivered (runs today)

| Piece | File |
| --- | --- |
| Field types `phone` (Vietnamese numbers to E.164, a lost leading zero restored, junk refused) and `email` (lower case, shape check) | `src/migration/stage.ts` |
| Table `identity` + `nameField`: a row needs one identity; same identity + same name (accents, case ignored) → duplicate kept once (`duplicateOf`); same identity + different name → rejected for review; same name + different identity → two parties; a name never merges anything | same |
| `bodyTemplate` in API targets: the body in the API's own shape, `$field` placeholders, empty identity objects dropped | `src/migration/apply.ts` |
| `crm.xlsx` (contacts with every case, deals with a weighted value, interactions) and its plan; the drafted document routes to `opensilk-crm-kit` | `tests/fixtures/crm.xlsx`, `examples/crm/` |
| Fixes found by this workbook: a status column in a table crashed `extract` (a variable renamed in P6a); a sheet of text data lost its first rows to a 3-row header (now a 2nd header row needs a merged group above it) | `src/evidence/extract.ts`, `src/profiling/regions.ts` |

On `crm.xlsx`: contacts 7 = 3 accepted + 4 rejected (1 duplicate, 1 look-alike for review, 1 without identity, 1 bad phone); against an in-memory spine that follows `cake.contact.resolve`, 3 stable `contact_id`s, the rerun replays all 3, no rejected row is ever sent.

Tests: 60 root (7 new), 15 quotation app, 6 ledger.

## Gaps

- Interactions (touch ledger) and deals are staged but not sent: no write action for them is on the open-cake server either.
- Merging duplicates after import is the user's decision through `cake.contact.merge` with proof (risk high) once it exists; this tool never merges.
