# Quotation app: the first app built from a workbook

The synthetic workbook [`quotation.xlsx`](../../../research/poc/fixtures/quotation.xlsx) became this app. Excel to Anything recovered the rules, the owner answered the questions, Clone Everything wrote the BusinessSpec, and the app runs on the OpenSilk core (open-silk `v0.7.0`, pinned by [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit)).

| From the workbook | In the app |
| --- | --- |
| Sheet `Items` (hidden) | price list `quotation_price_items`, items keyed by an immutable `item_id` (ULID) |
| Sheet `Quote` (form) | `quotations`: number, customer, date, valid until, status |
| Sheet `Lines` | `quotation_lines`: item, qty, unit price, discount, amount |
| `Lines!F = ROUND(D*E*(1-G),0)` | BR-7: same rounding, on exact decimals (`src/domain.ts`) |
| `Quote!C10 = SUMIFS(…)` | BR-2: total recomputed on every line change |
| `Quote!B6 = B5+15` | BR-1: valid until = date + 15 days |
| `IFERROR(VLOOKUP(…),0)` price | BR-6: **changed on purpose** (owner, Q2): an item without a price is refused instead of priced at 0 |
| Discount validation 0–0.3 | BR-8 |
| Status list Draft / Sent / Won / Lost | workflow draft → sent → won / lost; a sent quotation is locked |
| VAT 8% in `Quote!C11` | **out of scope** for this slice (owner, 2026-12-01): later through the accounting kit |

The confirmed business document, answers and trace are in [`spec/`](spec/): `business-doc.md`, `questions.md`, `traceability.json` (every BR / AT back to its cells), `clone/business-spec.json` (route: `opensilk-agent-kit`) and `clone/build-report.json`. Rebuild them with `node spec/make-spec.ts`.

## Run it

```bash
npm install                       # open-silk v0.7.0 release tarballs + fastify, kysely, zod, pg, xlsx
cp .env.example .env              # then set JWT_SECRET
docker compose up -d db
set -a; . ./.env; set +a
npm start                         # migrations (core, then quotation) and the API on :4100
npm run dev-users                 # demo tenant + Alice, Bob (salesperson), Maria (sales manager) with session tickets
```

```bash
# Maria loads the price list, Alice writes a quotation
curl -X POST localhost:4100/api/v1/quotation/price-items -H "Authorization: Bearer $MARIA" -H 'Idempotency-Key: price-list-0001' \
  -H 'Content-Type: application/json' -d '{"items":[{"itemCode":"00123","name":"Desk","unitPrice":1500000}]}'
curl -X POST localhost:4100/api/v1/quotation/quotations -H "Authorization: Bearer $ALICE" -H 'Idempotency-Key: quote-q-0001' \
  -H 'Content-Type: application/json' -d '{"number":"Q-0001","customer":"Demo Customer Co.","quoteDate":"2026-12-01"}'
```

| Endpoint | Action | Permission |
| --- | --- | --- |
| `POST /api/v1/quotation/price-items` | `quotation.price-items.upsert` | `quotation:price-list` (sales manager) |
| `POST /api/v1/quotation/quotations` | `quotation.quotation.create` | `quotation:write` |
| `POST /api/v1/quotation/quotations/:id/lines` | `quotation.line.add` | `quotation:write` |
| `POST /api/v1/quotation/quotations/:id/send` · `/win` · `/lose` | workflow | `quotation:write` |
| `GET /api/v1/quotation/quotations` · `/:id` | list, read | `quotation:read` (own) / `quotation:read-all` (manager) |

Every write takes an `Idempotency-Key`, accepts `?dryRun=1` where declared, and leaves an evidence record (`audit_logs`) and an event (`event_outbox`): all from the core runtime, none written by this app.

## Bring the workbook in

With the generic commands of Excel to Anything, on the run folder of `spec/make-spec.ts` (or of your own `draft` → answers → `spec`):

```bash
e2a="node ../../../cli.ts"   # or npx -y github:hoanganh8389/excel-to-anything
$e2a migrate "$RUN" --plan migration-plan.json --source quotation.xlsx            # dry-run: staged rows, reconciliation; sends nothing
$e2a migrate "$RUN" --plan migration-plan.json --source quotation.xlsx --apply \
     --api http://127.0.0.1:4100 --token manager="$MARIA" --token sales="$ALICE"     # through the API, one Idempotency-Key per row
$e2a verify  "$RUN" --plan migration-plan.json --source quotation.xlsx \
     --api http://127.0.0.1:4100 --token manager="$MARIA"                            # parity-report.json: VERIFIED / PARTIAL / BLOCKED
```

Mapping and read-back: [`migration-plan.json`](migration-plan.json) (tables, checks, references, API targets, `observe`). Typed inputs go through the API, never SQL; computed columns are recomputed by the app and compared with the workbook recalculated by the engine. On the example: price items 3 / 3, quotations 1 / 1, lines 3 accepted + 3 rejected (Q-0002 has no header in the workbook) = 6 source rows; `verify` checks 20 outputs: 11 passed, 9 excluded with that reason, 0 failed → **VERIFIED**. A rerun replays every call; one wrong cent in the database turns it **BLOCKED**.

## Tests

```bash
docker run -d --name e2a-pg -e POSTGRES_USER=e2a -e POSTGRES_PASSWORD=e2a -p 127.0.0.1:55433:5432 postgres:16-alpine
npm test          # 7 rule tests against the workbook values + 8 tests on a real Postgres (one fresh database per run), migrate + verify included
```

All in one: `scripts/reproduce.sh` (spec, database, dry-run import, tests). `node <agent-kit>/tools/opensilk.mjs verify --project .` checks the pinned core.

## What this slice does not do yet

Recorded as gaps in `spec/clone/build-report.json`: no screens (REST only); the server bootstrap is in the app because the core has no server package yet; "own records only" is checked by the app; quotations use app tables, not the core document lifecycle; the customer is text until a partner master is connected; tax is out of scope.

## License

This example's code is MIT. It runs with the OpenSilk core packages, which are GPL-2.0-or-later: distributing the app together with them follows the GPL.
