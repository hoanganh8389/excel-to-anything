# Step 6a: bring the data across (dry-run by default)

Commands: `e2a migrate <run> --plan migration-plan.json --source <file.xlsx>` (dry-run: staged rows and reconciliation in `<run>/migration/`), then with `--apply --api URL --token name=T` once the user approves the dry-run. The plan format is `contracts/migration-plan.schema.json`; a worked plan is `examples/quotation/app/migration-plan.json`. Write the plan with the user: which sheets are tables or forms, which columns are typed inputs (never computed columns), checks with their rule ids, references between tables, the API call for each table, and the `observe` entries that let `verify` read the computed values back.

1. Snapshot: file hash, row count per table, in `manifest.json`.
2. `migration-plan.json`: sheet / column → record / field, key, master-data mapping (customer name → partner id, item code → item id), units, dates, money columns, what is excluded and why.
3. Stage: raw → normalized → accepted / rejected, with the reason for each rejected row (duplicate key, missing reference, invalid value). Never fix values silently.
4. Import through the app's API or the kit's import path, in batches with an idempotency key, so a rerun does not duplicate. Never SQL into another app's tables or into a ledger.
5. `reconciliation.json`: accepted + rejected + excluded = rows in scope, per table; totals per money column and unit; every mismatch with its source rows.
6. Real import only after the user approves the dry-run. Opening balances for accounting go through the accounting kit's opening-balance document, never as journal rows.
