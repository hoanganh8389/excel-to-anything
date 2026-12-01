# P7: distribution (fresh install, benchmark, release 0.2.0)

Status: **done** 2026-12-01, except publishing to npm (needs the owner's npm login).

## Fresh install

`scripts/fresh-install-check.sh [ref]` does what a new user does, in a temporary folder: clone, `npm ci`, the core tests, the offline example tests, the CLI through `npx -y github:hoanganh8389/excel-to-anything#<ref>` on copies of the example workbooks (inspect, extract, draft with the gate closed, draft `--routing`, migrate with CRM identities, refusal of a non-workbook), `npx skills add`, the quotation spec reproduced, and, when given, the quotation app on Postgres (`TEST_DATABASE_URL`) and the shop sales on a disposable open-ketoan (`LEDGER_SERVER`, `LEDGER_API_KEY`).

Run on 2026-12-01 against `main`: 14 / 14 steps pass (the first run reported the skill step as failed because the check itself used `ls -R`, which skips the hidden `.agents/` folder; the install was correct and the check is fixed).

## Benchmark

`node benchmarks/run.ts --runs 5` measures the deterministic steps on every workbook with gold labels: structure 7 / 7 on all seven, recalculation 124 / 124 gold cells, rules found, findings, context size, time. Results in [`BENCHMARKS.md`](../../BENCHMARKS.md) and `benchmarks/results/2026-12-01.json`. The agent comparison (baseline vs Excel to Anything) stays **not measured**: no number about tokens, time saved or "90%" is published.

## Release 0.2.0

- Version 0.2.0 in `package.json` and the CLI; CHANGELOG section cut.
- Tag `v0.2.0` and a GitHub release. Install a fixed version: `npx -y github:hoanganh8389/excel-to-anything#v0.2.0 …`.
- **Not done:** `npm publish` and JSR. They need the owner's account (`npm login`, a JSR scope); the package is ready (`npm pack` builds `dist/`).
- CI: `.github/workflows/test.yml` runs the core tests on Linux, Windows and macOS with Node 22.18 and 24 once GitHub Actions is enabled for the account (it is blocked by billing today).

## Gate (brief §9, P7)

| Requirement | Evidence |
| --- | --- |
| Fresh install runs | the script above, 14 / 14 |
| Demo with source + fixture + report | `examples/quotation/app` (spec, migration plan, build report, parity), `examples/shop` (routing, ledger), `examples/crm` (identities, blocker) |
| Public claims match the evidence | README and BENCHMARKS quote only measured numbers; 90% always "design target"; the CRM blocker and the open-ketoan finding are stated |
