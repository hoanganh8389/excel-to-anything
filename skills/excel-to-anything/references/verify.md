# Step 6b: verify

Three checks, kept apart:

| Check | Question | Oracle |
| --- | --- | --- |
| Parity | Does the app give the same answer as the accepted Excel behaviour? | cached values the user trusts, or a recalculation by an independent engine |
| Acceptance | Does the app do the right business thing, including fixed Excel bugs? | `AT-n` from the confirmed document |
| Conformance | Does it respect OpenSilk (master data, permissions, events, accounting gate)? | the kit's verify and the Clone Everything build report |

## Parity

Command: `e2a verify <run> --plan migration-plan.json --source <file.xlsx> --api URL --token name=T` writes `<run>/parity-report.json` and exits 0 only when **VERIFIED**. Scope = the rules of the confirmed business document; oracle = the workbook recalculated by the engine; outputs of rows rejected at migration are *excluded* with the reason; outputs with no `observe` entry are *unchecked* (PARTIAL, or BLOCKED for money). Report the summary with its denominator; never edit the plan or the data to turn it green.

- Pick the outputs in scope (money first). Same inputs into Excel and the app.
- Money: exact decimal with the confirmed rounding, no float tolerance. Non-money: a tolerance declared per field.
- A stale cache is not an oracle. If cached and recalculated values differ, ask the user which is right.
- An Excel bug the user wants fixed is an approved deviation in `parity-report.json`, never a changed expected value.

`parity-report.json`: outputs in scope, checked, passed, failed, unsupported, skipped (with reasons), per criticality. A pass rate without its denominator is not a result.

## Done

All `AT-n` pass, every critical output checked or blocked with a reason, migration reconciles, rerun does not duplicate, permissions tested, app restarts with its data. Otherwise report `DRAFT`, `NEEDS_CONFIRMATION`, `PARTIAL` or `BLOCKED` with the reason. Fill the Clone Everything `build-report.json`.
