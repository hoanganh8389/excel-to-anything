# P6a: one workbook, several apps (routing) and approved deviations

Status: **done** 2026-12-01. First part of P6 (domain routes); P6b connects a sales workbook to the open-ketoan ledger, P6c the CRM case.

## Capability check (kits' own `plan`, 2026-12-01)

| Kit | Reused (status) | Custom work the kit leaves to the app | Blockers |
| --- | --- | --- | --- |
| crm-kit | crm-app, contact-spine, touch-ledger, channel-commands, documents, web-shell (partial); actions-api (available) | pipeline / opportunities / quotes, campaigns, channel connectors, receivables, loyalty | none |
| accounting-kit | **ledger-intake, posting-rules, pos-integration, business-app-integration, error-explain (available)**; standard, presets, item-master, flow-check (partial) | non-Vietnamese charts / tax, payroll, manufacturing costing, bank feeds | none |
| erp-kit | business-app-integration, ledger-intake (available); contact-spine, documents, master-data, module, item-master, flow-check (partial) | HRM / payroll, MRP, project management, WMS | none |

So the sales → accounting case (P6b) can go through an available ledger intake; the CRM case (P6c) builds on partial capabilities and records what it had to write.

## Delivered

| Piece | File |
| --- | --- |
| Routing plan `excel_to_anything_routing_plan@1`: apps with their tables (one owner each), forms, expected kit, events published / consumed | `src/handoff/split.ts`, `contracts/routing-plan.schema.json` |
| `draft --routing`: one business document per app in `apps/<app>/` (with its own rules, evidence, trace, questions, manifest so `check` / `spec` work per app), an `Integrations` section per app, `apps/connect.json` | `cli.ts`, `src/handoff/draft.ts` |
| Guards: a rule reading another app's table without consuming its event (`E2A-CROSS-APP-READ`), two owners for one table, unrouted tables, kit different from the plan, and Clone Everything's own `connect` findings (e.g. a consumed event nobody publishes) | `src/handoff/split.ts` |
| Approved deviations in the migration plan (`deviations`: target, cells, decision): `verify` counts them as deviations with the decision instead of failures; a deviation on another cell hides nothing | `src/verification/parity.ts`, schemas |
| Example: `tests/fixtures/shop.xlsx` (products, purchases, sales, stock, cash) and `examples/shop/routing-plan.json` → Shop Sales (erp-kit), Shop Inventory (erp-kit), Shop Accounting (accounting-kit), wired by `sales.invoice.issued` and `inventory.receipt.posted` | `examples/shop/` |

Tests: 53 root (5 new), 15 app.

## Gaps

- The routing plan is written by a person or an agent; `draft` does not propose one yet.
- Event payloads are named, not specified (field lists, idempotency key): P6b defines the one that reaches the ledger.
