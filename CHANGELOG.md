# Changelog

## Unreleased

- P1 `inspect` / `profile`: read-only workbook profile (safe loader with ZIP limits, OOXML scan, regions and headers, column profiles, keys and references, formula families, unsupported and risk findings), schema `contracts/workbook-profile.schema.json`, 25 tests. Runtime dependency: SheetJS CE only.
- ADR-0001 and ADR-0002 accepted.
- P0 research: 24 projects reviewed, 9 run on seven synthetic workbooks with gold values (docs/research/). Formualizer + inspect step and IronCalc 124/124; ExcelJS crashes on other writers' tables; IronCalc needs 258 s for 1,000 whole-column lookups.
- ADR-0001 (reader and evaluator) and ADR-0002 (runtime) proposed. kit-lock.json pins Clone Everything 0.2.0 and the four kits.

## 0.1.0 — 2026-12-01

- Agent Skill `excel-to-anything`: read-only inspection, cell-level evidence, business document and questions, hand-off to Clone Everything, migration dry-run and parity rules.
- Worked example `examples/quotation`: synthetic workbook, evidence, answered questions, business document (`clone-everything check`: READY).
- Implementation brief, research plan (P0), benchmark plan.
- Planned, not shipped: the deterministic `excel-to-anything` CLI.
