# Contracts

Excel to Anything reuses Clone Everything's schemas as they are (`business-spec`, `acceptance`, `build-report`, pinned version). This folder only holds Excel-specific sidecars.

| Schema | Written by | Since |
| --- | --- | --- |
| `workbook-profile.schema.json` (`excel_to_anything_profile@0`) | `inspect --json`, `profile`, `extract` | P1 |
| `excel-evidence.schema.json` (`excel_evidence@1`) | `extract` | P2 |
| `business-context.schema.json` (`excel_business_context@1`) | `extract` | P2 |
| `traceability.schema.json` (`excel_traceability@1`) | `draft`, `spec` | P3 |
| `migration-plan.schema.json` (`excel_to_anything_migration_plan@1`) | written by a person / agent, read by `migrate` and `verify` | P5 |
| `reconciliation.schema.json` (`excel_to_anything_reconciliation@1`) | `migrate` | P5 |
| `parity-report.schema.json` (`excel_to_anything_parity_report@1`) | `verify` | P5 |
| `routing-plan.schema.json` (`excel_to_anything_routing_plan@1`) | written by a person / agent, read by `draft --routing` | P6a |

 The hand-written [examples/quotation/evidence.json](../examples/quotation/evidence.json) predates `extract` (draft format `excel_evidence@0`).
