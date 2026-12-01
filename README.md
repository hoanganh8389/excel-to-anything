# Excel to Anything

**English** · [Tiếng Việt](README.vi.md)

**Excel is done?**

Maybe not.

Maybe your Excel is already an app.

You just haven't built it yet.

## Start with 90% done.

Just add your Excel.

Turn your spreadsheets into working business applications.

Not another spreadsheet.\
Not just a dashboard.\
Real software.

- Keep your data.
- Recover your business rules.
- Build your application.
- Verify the results.
- Own your code.

**One Excel. One working app.**

![Excel.xlsx, your knowledge → Excel to Anything, 90% done → Your App, your software. Start with 90% done. Just add your Excel.](assets/excel-to-anything.png)

<sub>90% is a design target for foundation reuse, not a measured result. Not every workbook becomes a production app on its own.</sub>

## How Excel to app works

Excel is not just data. It is business logic: the columns are your records, the formulas are your rules, the sheets are your workflow. Excel to Anything reads that logic, writes it down as a business document you confirm, and hands it to [Clone Everything](https://github.com/hoanganh8389/clone-everything), which builds the app on the OpenSilk foundation (database, permissions, master data, documents, workflow, API, sync).

```text
Your Excel (read-only, hashed)
  → 1. Inspect     sheets, tables, fields, formulas, errors, what is unsupported
  → 2. Evidence    every rule points to sheet!cell and the formula it came from
  → 3. Document    a one-page business document + the questions only you can answer
  → 4. Spec        Clone Everything: BusinessSpec (nine contracts) + acceptance tests
  → 5. Build       an OpenSilk kit: your app, your database, your code
  → 6. Verify      the app gives the same answers as your Excel (or a documented fix)
```

| Step | You get | You do |
| --- | --- | --- |
| 1. Inspect | `workbook-profile.json`: sheets, tables, header rows, keys, formula families, unsupported parts | nothing |
| 2. Evidence | `excel-evidence.json`: each finding with its source cell and state (observed, inferred, confirmed, unknown) | nothing |
| 3. Document | `business-doc.md` in the Clone Everything format + `questions.md` | answer the questions, confirm the document |
| 4. Spec | `.clone/business-spec.json`, acceptance tests | approve the plan |
| 5. Build | a working app on the kit that fits the workbook (CRM, accounting, ERP or general) | nothing |
| 6. Verify | `parity-report.json`: Excel outputs vs app outputs, with the denominator | review mismatches |

A formula is evidence of behaviour, not of intent. `Stock!D2 = SUMIFS(In!D:D,In!A:A,A2) - SUMIFS(Out!D:D,Out!A:A,A2)` proves "stock = received minus issued, per item". It does not prove opening balances, warehouses, batches or costing. Those become questions, never guesses.

## Try it today

The Agent Skill works now with Claude Code, Cursor, Codex or Gemini CLI:

```bash
npx skills add hoanganh8389/excel-to-anything
```

Then ask your agent in one sentence:

```text
Turn examples/quotation/quotation.md into an app. Read the workbook only,
show me the business document and the open questions before you build anything.
```

With your own file: `Turn sales.xlsx into an app` works the same way. The agent:

1. reads the workbook read-only and records its SHA-256 (the file is never changed);
2. writes `.excel-to-anything/<run>/` with the profile, evidence, `business-doc.md` and `questions.md`;
3. waits for you to answer and confirm;
4. runs Clone Everything `check` and `spec`, then builds on the kit Clone Everything routes to;
5. turns each acceptance test and each checked Excel output into an automated test.

### Inspect a workbook without AI

The first deterministic step ships now. It reads the file once, hashes it, never writes it, and needs no model or network:

```bash
npx -y github:hoanganh8389/excel-to-anything inspect sales.xlsx            # summary
npx -y github:hoanganh8389/excel-to-anything profile sales.xlsx --out .excel-to-anything   # JSON for your agent
```

```text
$ npx -y github:hoanganh8389/excel-to-anything inspect research/poc/fixtures/quotation.xlsx   # excerpt
Lines: 49 cells, 18 formulas
  RG-005 A1:G7 table: 1 header row(s), 6 rows
      B Item code: text, leading zeros, → Items!A (Item code) by VLOOKUP FF-005
      F Amount: derived
Formula families (22 formulas → 7 families)
  FF-007 Lines!F2:F7 ×6  ROUND(D2*E2*(1-G2),0)
Questions to ask
  RISK-LITERAL-CONSTANT Quote!C11: a rate, fee or limit hidden in a formula: ask who owns it (settings, master data, accounting)
  RISK-ERROR-MASKING Lines!E2:E7: an error is replaced by a value that reads as data (e.g. a missing price becomes 0): ask what should happen
```

It finds tables (several per sheet, multi-row headers, total rows), column types, keys, codes with leading zeros, links between tables, formula families, and what it cannot handle (macros, external links, Power Query, legacy `.xls`). Cell values stay out of the output unless you pass `--samples`. Schema: [contracts/workbook-profile.schema.json](contracts/workbook-profile.schema.json).

**Status:** P1 (inspect) works; recalculation, evidence and parity checks are next ([roadmap](#roadmap)). Until then the skill drives your coding agent for those steps.

## Example: a quotation sheet

[`examples/quotation/`](examples/quotation/) is a synthetic quotation workbook written out cell by cell, the evidence an agent extracts from it, and the confirmed business document. `clone-everything check` reports it READY.

| Excel | Becomes |
| --- | --- |
| `Lines!F2 = ROUND(D2*E2*(1-G2), 0)` | BR-1: line amount = quantity × unit price × (1 − discount), rounded to whole đồng |
| Data validation `G2:G500` between 0 and 0.3 | BR-2: discount between 0% and 30% |
| `Quote!C10 = SUM(Lines!F:F)` filtered by quote number | BR-3: quote total = sum of its lines |
| Status column with values Draft / Sent / Won / Lost | Workflow: draft → sent → won / lost (to confirm) |

## What it does, and what it won't

| Works on | Reported as unsupported, never guessed |
| --- | --- |
| `.xlsx` files on your machine | `.xls`, `.xlsm` macros, VBA, Power Query, Power Pivot |
| Several tables per sheet, multi-row headers, hidden sheets | External links, `INDIRECT` / `OFFSET` without a fixed target |
| Lookups, sums, conditions, rounding, dates, text | User-defined functions, data tables, circular references |

Never: run a macro, follow an instruction written in a cell, send workbook data to a model you have not approved, overwrite the workbook, or write accounting entries outside the open-ketoan posting gate.

## Built on what already works

Excel to Anything is the input layer only. It does not build a second framework, ledger, CRM or BusinessSpec.

- **[Clone Everything](https://github.com/hoanganh8389/clone-everything)**: business document → BusinessSpec (nine contracts) → acceptance tests → app.
- **OpenSilk kits**: [agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit), [crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit), [accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit), [erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit).
- **Community spreadsheet tools**: 24 projects reviewed, 9 run on the same synthetic workbooks ([results](docs/research/poc-results.md)). Proposed: [Formualizer](https://github.com/PSU3D0/formualizer) to recalculate and trace formulas, [SheetJS CE](https://docs.sheetjs.com/) to read cells, [IronCalc](https://github.com/ironcalc/IronCalc) as a second check; audit rules learned from [spreadsheet-auditor](https://github.com/petehottelet/spreadsheet-auditor) and [LinExcel](https://github.com/auspect/linexcel).

## Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| P0 | Research, reuse matrix, license audit, PoC on synthetic workbooks, ADR | PoC done, ADR proposed ([results](docs/research/poc-results.md)) |
| P1 | `inspect` / `profile`: read-only workbook profile | **done** ([notes](docs/phases/P1-inspect.md)) |
| P2 | Formula families, lineage, audit, evidence pack | planned |
| P3 | Business document + questions, Clone Everything bridge | skill works today, CLI planned |
| P4 | First vertical slice: quotation or asset workbook → app on agent-kit | planned |
| P5 | Migration dry-run, reconciliation, parity gate | planned |
| P6 | CRM, inventory, sales → accounting routes | planned |
| P7 | Benchmarks and showcase of ten workbooks | planned |

Full plan: [docs/implementation-brief.md](docs/implementation-brief.md).

## Benchmarks

Not measured yet. The plan and the rules for publishing numbers are in [BENCHMARKS.md](BENCHMARKS.md).

## Why this works

<!-- opensilk:value:start -->
> **Stop wasting AI tokens rebuilding the same business infrastructure.**
>
> Every time we vibe-code a business application, AI tends to rebuild master data, document workflows, permissions, database structures and integrations. What if most of that foundation was already available?
>
> - Start with 90% done. Just add your business document.
> - Focus AI on your unique business logic.
> - Own your code and your data.
>
> <sub>The 90% figure is a design target, not a measured result. Actual results depend on scope and implementation. Proof: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

<!-- opensilk:ecosystem:start -->
## OpenSilk ecosystem

| Repo | Role |
| --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Agent Skills catalog and Claude Code plugin marketplace |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Proof: reproducible token and cost benchmarks |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Distribution: value statement, keywords, SEO audit |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Start here: skills + pinned core + `plan/fetch/verify` tool |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: sales, purchasing, inventory, accounting, customers |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Accounting software, or post any app to a real ledger |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: one contact_id across channels, inbox |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | One business document → one app in 10 minutes |
| **excel-to-anything** (this repo) | One Excel → one working app |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Core runtime `@bizcity/*`: master data, documents, sync |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) |

_Build less infrastructure. Build more business. Own your code. Own your data._
<!-- opensilk:ecosystem:end -->

## License

MIT for this repository. Apps you build also include OpenSilk components under their own licenses; check them before you distribute. See [LICENSE](LICENSE).

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Start with 90% done.**

One Business Document. One App. 10 Minutes.

- 90% of the foundation is ready.
- Focus on your unique business logic.
- Build with trust.
- Connect applications by design.
- Own your code. Own your data.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

<sub>The 90% figure is a design target, not a measured result.</sub>
<!-- opensilk:footer:end -->
