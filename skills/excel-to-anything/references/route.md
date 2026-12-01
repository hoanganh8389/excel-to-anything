# Step 5: spec and build through Clone Everything

1. `e2a check <run folder> --source <file.xlsx>` runs Clone Everything's own `checkDoc` (pinned in `kit-lock.json`) plus the Excel gate: answered money / identity questions, evidence for every `BR-n` (or `(new requirement)`), a real rule behind every `AT-n`, the workbook unchanged. Not READY (exit 4): fix the document with the user, not by guessing.
2. `e2a spec <run folder> --source <file.xlsx>` → `.clone/business-spec.json` (nine contracts, `clone_everything_spec@2`), `.clone/acceptance-tests.md`, `.clone/build-report.json`, and `traceability.json` (BR / AT → EV → workbook ranges). It refuses while the gate is closed.
3. Install the Clone Everything skill for the build itself: `npx skills add hoanganh8389/clone-everything` (its CLI: `npx -y github:hoanganh8389/clone-everything …`).
4. Show the plan: route kit, records, rules, what is reused, what you will write, open gaps. Wait for approval.
5. Build following the Clone Everything skill (its build and verify references) and the routed kit's own skill. Pin the kit version.

## Several apps in one workbook

Write `routing-plan.json` with the user (`contracts/routing-plan.schema.json`, example `examples/shop/routing-plan.json`), then `e2a draft <file.xlsx> --routing routing-plan.json`: one `apps/<app>/business-doc.md` per app, gated one by one with `check` / `spec`. It refuses a rule that reads another app's table unless that app consumes an event from the owner.


One workbook can hold several bounded contexts (purchasing, stock, accounting). Write one business document per app, run `clone-everything connect doc1.md doc2.md …`, and keep `routing-plan.json` with: app, primary kit, extra capabilities, data authority (which app owns which record), gaps. Each app has its own database and talks to the others through events (outbox / inbox), never through the other app's tables.

## Domain guardrails

- Accounting (cash, invoices, receivables, ledgers): only through the accounting kit's posting gate. No account numbers, tax rates or costing in your code; never derive journal entries from `SUMIFS` columns.
- Customers / CRM: identity by ID; a name is not an identity; merge only with the user's approval. In the migration plan use field types `phone` / `email` and `identity` on the table (`examples/crm/migration-plan.json`): duplicates are kept once, look-alikes go to review.
- Stock: one authority per item and warehouse; Excel's "received − issued" is not a costing method.
- POS / retail: no POS kit is published yet. Build a sales app on erp-kit or agent-kit and say so; do not call it a POS integration.
