# Step 5: spec and build through Clone Everything

1. Install or open Clone Everything: `npx skills add hoanganh8389/clone-everything`, CLI `node <clone-everything>/cli.ts` (Node ≥ 22.18) or `deno run -A jsr:@opensilk/clone-everything/cli`.
2. `clone-everything check business-doc.md` → READY. Not READY: fix the document with the user, not by guessing.
3. `clone-everything spec business-doc.md --out .clone` → `business-spec.json` (nine contracts), `acceptance-tests.md`, `build-report.json`.
4. Show the plan: route kit, records, rules, what is reused, what you will write, open gaps. Wait for approval.
5. Build following the Clone Everything skill (its build and verify references) and the routed kit's own skill. Pin the kit version.

## Several apps in one workbook

One workbook can hold several bounded contexts (purchasing, stock, accounting). Write one business document per app, run `clone-everything connect doc1.md doc2.md …`, and keep `routing-plan.json` with: app, primary kit, extra capabilities, data authority (which app owns which record), gaps. Each app has its own database and talks to the others through events (outbox / inbox), never through the other app's tables.

## Domain guardrails

- Accounting (cash, invoices, receivables, ledgers): only through the accounting kit's posting gate. No account numbers, tax rates or costing in your code; never derive journal entries from `SUMIFS` columns.
- Customers / CRM: identity by ID; a name is not an identity; merge only with the user's approval.
- Stock: one authority per item and warehouse; Excel's "received − issued" is not a costing method.
- POS / retail: no POS kit is published yet. Build a sales app on erp-kit or agent-kit and say so; do not call it a POS integration.
