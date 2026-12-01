# OpenSilk capability map (P0)

Read on 2026-12-01 from each kit's `opensilk.json` at the commit below. Status words are the kits' own: `available`, `partial`, `planned`. Excel to Anything never claims more than this table. Pins are in [`kit-lock.json`](../../kit-lock.json).

| Kit (commit) | Core pins | Capabilities |
| --- | --- | --- |
| opensilk-agent-kit (`2c1f7f435548`) | open-silk v0.7.0 | actions-api **available**; module, authz, master-data, documents, sync, web-shell partial; cache planned |
| opensilk-crm-kit (`d48d471c963f`) | open-silk v0.7.0, open-cake | the open-silk set above + crm-app, contact-spine, touch-ledger, channel-commands partial; contact-lookup-api planned. **Measured 2026-12-01:** open-cake `89cf459` answers 501 for `cake.contact.resolve` / `lookup` / `merge` (spec only); list works ([P6c](../phases/P6c-crm.md)) |
| opensilk-accounting-kit (`e7866e55f6c2`) | open-silk v0.7.0, open-ketoan | ledger-intake, posting-rules, business-app-integration, pos-integration, error-explain **available**; accounting-standard, flow-check, accounting-module, item-master, presets, mcp, fixed-assets partial; manufacturing-costing planned |
| opensilk-erp-kit (`d9c33111872c`) | open-silk v0.7.0, open-ketoan | union of agent-kit and accounting-kit capabilities |
| clone-everything (`c5d397fc7b55`, 0.2.0) | n/a | `clone_everything_spec@2` (nine contracts), `check`, `spec`, `connect`, routes to the four kits |

## What this means for Excel to Anything

| Workbook content | Route | Reality check |
| --- | --- | --- |
| Quotation, assets, contracts, approvals | agent-kit | module / authz / documents are partial: the first vertical slice (P4) must list which parts it had to write and record them as gaps |
| Customers, leads, interactions | crm-kit | contact-spine partial; identity from names stays a question |
| Cash, invoices, receivables | accounting-kit | ledger-intake and posting-rules available: entries go through the posting gate only |
| Purchasing, stock, sales | erp-kit | manufacturing-costing planned; stock costing never derived from Excel `SUMIFS` |
| Retail till / POS | erp-kit or agent-kit | `pos-integration` is available on the accounting side, but there is **no POS kit**; a sales app built here is not called a POS integration |
| Payroll, tax computation | none | not in any manifest: report as a gap, do not build silently |
