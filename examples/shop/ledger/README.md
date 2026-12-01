# Shop sales into a real ledger (open-ketoan)

The **Shop Accounting** side of [the shop example](../README.md): the sales of `shop.xlsx` become `sale` documents through the open-ketoan ledger intake ([`bizcity_ledger_intake@1`](https://github.com/hoanganh8389/open-ketoan/blob/main/docs/contracts/BIZCITY-LEDGER-INTAKE-v1.md)). The app tells what happened; open-ketoan's Kernel decides the entries. This code writes no account number, no tax rate and no cost price.

```text
shop.xlsx ─ stage (excel-to-anything) ─┬─ Products → PUT /api/v1/products         (item master, owned by the ledger)
                                        └─ Sales   → one sale document per invoice → dry-run → submit (Idempotency-Key docKey@vN)
                                                                                      → pending at ACC14 → the accountant posts → entries
```

## Run it against a disposable open-ketoan

Never point this at a real company. One way, with the open-ketoan images built from its repository:

```bash
docker network create e2a-ledger-net
docker run -d --name e2a-ledger-db --network e2a-ledger-net -e POSTGRES_DB=ketoan -e POSTGRES_USER=ketoan -e POSTGRES_PASSWORD=<db-pass> postgres:16-alpine
docker run --rm --network e2a-ledger-net --entrypoint node -e DATABASE_URL=postgres://ketoan:<db-pass>@e2a-ledger-db:5432/ketoan \
  -e JWT_SECRET=<32+ chars> -e SEED_API_KEY=<api-key> -e DB_APP_PASSWORD=<app-pass> ketoan-api:latest dist/db/setup.js
docker run -d --name e2a-ledger-api --network e2a-ledger-net -p 127.0.0.1:55480:4100 -e AUTO_MIGRATE=0 \
  -e DATABASE_URL=postgres://ketoan_app:<app-pass>@e2a-ledger-db:5432/ketoan -e JWT_SECRET=<32+ chars> ketoan-api:latest

node examples/shop/ledger/post-sales.ts tests/fixtures/shop.xlsx --server http://127.0.0.1:55480 --key <api-key>             # dry-run
node examples/shop/ledger/post-sales.ts tests/fixtures/shop.xlsx --server http://127.0.0.1:55480 --key <api-key> --submit --post-as-accountant
```

```text
shop.xlsx: 3 sale document(s) from 4 line(s); reconciliation balanced
  products → item master: 3
  e2a-shop:CN01:sale:HD-01 total 450000: dry-run pending
  …
  accountant (ACC14): posted 3, errors []
  cash 2026-12-02: workbook 450000, ledger 450000 equal
  cash 2026-12-03: workbook 270000, ledger 270000 equal
```

`--post-as-accountant` performs the accountant's step at **ACC14** (Định khoản tự động) on a demo tenant only. In a real shop the documents wait as `pending` until the accountant posts them.

open-ketoan's own check passes on a generated document: `npx bizcity event check hd-01.json` → L1, L2, L1–L4 (100/100), L5 dry-run posting (debit 900,000 = credit 900,000), **KẾT LUẬN: PASS**, with one warning for the demo tenant (`IN-CFG-001`, no accounting profile declared: the chief accountant's job).

## Decisions the workbook cannot make

[`decisions.json`](decisions.json): branch `CN01`, tax code `KCT`, unit, payment method `TM`. They are **synthetic** here; a real shop takes them from its accountant and from its catalog (`node examples/pos-mini/pos-mini.mjs --catalog` in open-ketoan).

## Tests

```bash
node --test examples/shop/ledger/test/ledger.test.ts                                           # 3 offline tests
LEDGER_SERVER=http://127.0.0.1:55480 LEDGER_API_KEY=<api-key> node --test --test-concurrency=1 examples/shop/ledger/test/ledger.test.ts   # + 3 on the ledger
```

| Case | Result |
| --- | --- |
| dry-run | nothing stored |
| submit, then the same call again | `pending`, then the first answer replayed; one document |
| wrong API key, wrong total | 401 / `VALIDATION_ERROR` (`IN-SUM-005`), nothing stored; the retry stores it once |
| accountant posts | `posted`, debit = credit for every document, cash per day = workbook `Cash` sheet |
| an older version after version 2 | 409 conflict |
| a sale line whose product is not in the price list | rejected by `stage` before any call |

## Finding for open-ketoan

A document carrying an item code that is not in the catalog (`0999`) was accepted, the item was **created**, and the document posted. The open-ketoan `AGENTS.md` says unknown codes go to pre-check with `IN-ITEM-*` and items are never created from documents; its `docs/api/09-danh-muc.md` says items are added automatically. The two disagree; reported to the owner, not changed here. Excel to Anything does not depend on either behaviour: unknown codes are rejected at staging.
