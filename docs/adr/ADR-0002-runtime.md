# ADR-0002: orchestration runtime

Status: **accepted** by the owner on 2026-12-01.

## Decision

TypeScript on Node ≥ 22.18 (type stripping, no build step), the same as Clone Everything. Published as an npm / JSR package with a `cli.ts`; the deterministic commands (`inspect`, `profile`, `evidence`, `verify`) need no AI model and no network.

Python tools are not required. When a user opts into a cross-check (openpyxl, LinExcel, spreadsheet-auditor), it runs in a throwaway container with the workbook mounted read-only and no network after install, as in `research/poc/src/python_tools.sh`.

## Why

- P0 found Node packages good enough for every runtime need (ADR-0001); a second language would double install support for users.
- Clone Everything is TypeScript: the bridge (`business-doc.md` → `check` → `spec`) stays in one process.
- WASM (Formualizer) runs the same on Windows, macOS and Linux.

## Consequences

Dev dependencies stay in `research/poc/` and never enter the published package. The published package depends on `formualizer` and `xlsx` only; `@ironcalc/nodejs` is optional.
