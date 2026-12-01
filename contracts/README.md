# Contracts

Excel to Anything reuses Clone Everything's schemas as they are (`business-spec`, `acceptance`, `build-report`, pinned version). This folder only holds Excel-specific sidecars, **planned** for P2:

- `excel-evidence.schema.json`: evidence entries (`EV-n`, sheet, range, formula / validation / value, state, rule, tests). Draft shape: [examples/quotation/evidence.json](../examples/quotation/evidence.json).
- `workbook-profile.schema.json`, `parity-report.schema.json`, `routing-plan.schema.json`, `migration-plan.schema.json`.
