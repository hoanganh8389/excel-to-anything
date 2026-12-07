# Excel to Anything — Start with 90% done

**English** · [Tiếng Việt](README.vi.md)

**One Excel. One working app.**

<sub>Start with 90% done. Just add your Excel. The 90% figure is a design target, not a measured result.</sub>

**Excel is done?**

Maybe not.

Maybe your Excel is already an app.

You just haven't built it yet.

## Turning Excel into an app with AI is easy. But...

Ask an AI to "turn this spreadsheet into an app" and you get something with a nice UI in an hour.

Then, as you get ready to replace the spreadsheet for real, the questions start:

- Did the AI understand what my formulas actually do, or did it guess?
- Are the numbers in the app the same as in my Excel?
- Did the import lose rows, or create duplicates when it ran twice?
- Is the data safe, and can each person see only what they should?
- When I add sales, stock or accounting next, will the data connect?
- If something is wrong, can I trace it back to the cell it came from?
- Do I still own my file, my data and my code?

Building an app from a spreadsheet has become easy. **Building one you can trust with the numbers your business runs on is still hard.** Excel to Anything reads your workbook as evidence, asks instead of guessing, and builds on a shared foundation, so you don't solve those problems from zero every time.

## The pain of vibe coding, and how Excel to Anything answers it

| Pain when vibe coding | Value | What Excel to Anything does |
| --- | --- | --- |
| You don't know whether the AI designed the database correctly | [Standard](https://github.com/hoanganh8389/open-silk#01-standard) | Sheets and columns become a business document, then a BusinessSpec on OpenSilk entities and shared master data, not an ad-hoc schema. |
| You don't know whether the system has security holes | [Standard](https://github.com/hoanganh8389/open-silk#01-standard) | Roles, permissions and data scope come from the OpenSilk core. The workbook is untrusted input: no macros, no external links, no instructions taken from cells. |
| The demo works, then production throws errors | [Trust](https://github.com/hoanganh8389/open-silk#02-trust) | The gate stays closed while a money or identity question is open; acceptance tests and checked Excel outputs become automated tests. |
| You don't know whether the numbers are really correct | [Trust](https://github.com/hoanganh8389/open-silk#02-trust) | `verify` compares every in-scope app output with the recalculated workbook: `VERIFIED` / `PARTIAL` / `BLOCKED`, with the denominator. |
| You don't know where an error is or how to recover | [Trust](https://github.com/hoanganh8389/open-silk#02-trust) | `traceability.json` links every `BR-n` / `AT-n` back to `sheet!cell`; the file is hashed and never written, so you can always start again from the original. |
| You build another app, but the data doesn't flow between them | [Continuity](https://github.com/hoanganh8389/open-silk#03-continuity) | The app is built by Clone Everything on OpenSilk, so it can connect to other OpenSilk apps through shared contracts. CRM, inventory and sales → accounting routes: planned (P6). |
| Every app has its own master data, so you enter everything twice | [Continuity](https://github.com/hoanganh8389/open-silk#03-continuity) | Columns that point to items, customers or branches map to shared master data, not to a new list per app. |
| The UI looks good, but staff struggle to use it | [Usability](https://github.com/hoanganh8389/open-silk#04-usability) | Screens use OpenSilk's shared list, form and detail building blocks; the workflow comes from the status list your team already uses. |
| The more data you have, the slower the software gets | [Scalability](https://github.com/hoanganh8389/open-silk#05-scalability--evolvability) | Data moves out of a growing file into PostgreSQL on the OpenSilk core; large-scale performance is still being measured. |
| A new feature breaks an old one | [Evolvability](https://github.com/hoanganh8389/open-silk#05-scalability--evolvability) | Every rule has an acceptance test and every checked Excel output a parity test; a change must keep them all green. |
| A new AI agent or developer joins and can't understand the system | [Evolvability](https://github.com/hoanganh8389/open-silk#05-scalability--evolvability) | The business document, its evidence and the open questions live next to the code, readable by people and any coding agent. |
| The AI keeps rewriting code, burning tokens and time | [Simplicity](https://github.com/hoanganh8389/open-silk#06-simplicity--reusability) | `inspect` / `profile` / `extract` are deterministic and need no model; the AI writes only the business rules, the rest is reused. |
| Thousands of people rebuild the same features again and again | [Reusability](https://github.com/hoanganh8389/open-silk#06-simplicity--reusability) | Excel to Anything adds no framework of its own: it reuses Clone Everything's schemas and the OpenSilk kits. |
| You replace SaaS, only to depend on a vibe-coding platform | [Sovereignty](https://github.com/hoanganh8389/open-silk#07-sovereignty) | Any coding agent; no workbook data leaves your machine without your approval. Your file, your database, your code. |

## Just add your Excel.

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

### Read the business out of a workbook, without AI

The deterministic steps ship now. They read the file once, hash it, never write it, and need no model or network:

```bash
npx -y github:hoanganh8389/excel-to-anything extract sales.xlsx --out .excel-to-anything
```

```text
$ npx -y github:hoanganh8389/excel-to-anything extract research/poc/fixtures/inventory.xlsx   # excerpt
Rules found (formula families, in column names)
  EV-001 Stock[In] = SUMIFS(In[Qty],In[Item],[Item])   [4/4 match saved values]
  EV-002 Stock[Out] = SUMIFS(Out[Qty],Out[Item],[Item])   [4/4 match saved values]
  EV-003 Stock[Closing] = [Opening]+[In]-[Out]   [4/4 match saved values]
Other evidence
  EV-006 reference: In[Item] refers to Stock[Item]
  EV-008 key: Stock[Item] is unique and filled in every row
```

Every formula is recalculated by an independent engine ([Formualizer](https://github.com/PSU3D0/formualizer)) and compared with what Excel saved, so a file saved with stale values is caught. Each rule is written in column names, with the inputs it really reads. The run folder holds `excel-evidence.json`, `business-context.json` (a compact pack for your agent: 1.2 KB for a 4.9 MB, 20,000-row workbook), `audit-report.json` and a draft `questions.md` ordered by impact: money, identity, workflow. Cell values stay out of every file. `inspect` prints the structure only: tables (several per sheet, multi-row headers, total rows), keys, links, what is unsupported (macros, external links, Power Query, legacy `.xls`).

### From workbook to BusinessSpec, with a person in the loop

```bash
e2a="npx -y github:hoanganh8389/excel-to-anything"
$e2a draft sales.xlsx --out .excel-to-anything     # evidence + business-doc.md + questions.md
#   you: replace every <to confirm: …>, answer the money and identity questions
$e2a check .excel-to-anything/<run> --source sales.xlsx   # gate: READY or exit 4 with the reasons
$e2a spec  .excel-to-anything/<run> --source sales.xlsx   # .clone/business-spec.json for Clone Everything
```

The draft only states what the workbook proves: records, the shared lists they point to (item, customer, branch…), the workflow read from a status list, one rule per formula family and one acceptance test per rule, each citing its evidence. What only you know (purpose, roles, who owns a rate) stays `<to confirm: …>`. The gate stays closed while those are open, while a money or identity question has no answer, while a rule has no evidence and is not marked `(new requirement)`, or when the workbook changed since extract. `spec` then calls Clone Everything's own code (pinned) and writes `traceability.json`: every `BR-n` and `AT-n` back to the cells it came from.

**Status:** P1–P4 work. The first app built from a workbook runs: [examples/quotation/app](examples/quotation/app/), a quotation app on the OpenSilk core with roles, workflow, the workbook imported through its API and every amount equal to Excel (15 tests on a real Postgres). P5 made the import and the check generic: `migrate` (dry-run, reconciliation, `--apply` through the app's API with one Idempotency-Key per row) and `verify` (every in-scope output of the app against the recalculated workbook, `VERIFIED` / `PARTIAL` / `BLOCKED`). Next: CRM, inventory and sales → accounting routes (P6) ([roadmap](#roadmap)).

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
| P2 | `extract`: recalculation, lineage, audit, evidence and context pack | **done** ([notes](docs/phases/P2-evidence.md)) |
| P3 | `draft` / `check` / `spec`: business document, questions, gate, Clone Everything bridge | **done** ([notes](docs/phases/P3-handoff.md)) |
| P4 | First vertical slice: quotation workbook → [running app on agent-kit](examples/quotation/app/) | **done** ([notes](docs/phases/P4-first-app.md)) |
| P5 | `migrate` / `verify`: staged import with reconciliation, replay without duplicates, parity gate | **done** ([notes](docs/phases/P5-migrate-verify.md)) |
| P6 | CRM, inventory, sales → accounting routes | in progress: one workbook → several apps ([P6a](docs/phases/P6a-routing.md)) and sales posted to a real open-ketoan ledger ([P6b](docs/phases/P6b-ledger.md), [example](examples/shop/ledger/)) done; CRM identities and duplicates done, writing contacts **blocked** by open-cake ([P6c](docs/phases/P6c-crm.md)) |
| P7 | Fresh-install check, benchmark of the deterministic steps, release 0.2.0 | **done** ([notes](docs/phases/P7-distribution.md)); npm publish and the agent benchmark of ten workbooks: not yet |

Full plan: [docs/implementation-brief.md](docs/implementation-brief.md).

## Benchmarks

Not measured yet. The plan and the rules for publishing numbers are in [BENCHMARKS.md](BENCHMARKS.md).

## Why this works

<!-- opensilk:value:start -->
> **Stop wasting AI tokens rebuilding the same business infrastructure.**
>
> Every time we vibe-code a business application, AI tends to rebuild master data, document workflows, permissions, database structures and integrations. What if most of that foundation was already available?
>
> - Start with 90% done. Build with Dual Trust.
> - AI does not rebuild the foundation. People do not need to become technical experts. Both focus on the business.
> - Own your code and your data.
>
> <sub>The 90% figure is a design target, not a measured result. Actual results depend on scope and implementation. Proof: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

<!-- opensilk:scoreboard:start -->
## Vision and scoreboard for AI-built business applications

**Vision:** Anyone can build and own trustworthy software with AI.

**Mission:** Democratize ownership of technology, data and business operations, so people and AI can build, use, replace and upgrade applications independently as one continuous, trusted, self-owned system.

**North Star:** Time and cost to turn a business intent into a correct, safe, verifiable and maintainable result, not lines of code generated.

| North Star metric | D90 target | D365 target |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>These are R&D targets, not measured results; baselines are being measured. Live status, evidence and all 59 metrics: [OpenSilk Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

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
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | The app you built with AI → evidence it is ready for production |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Core runtime `@bizcity/*`: master data, documents, sync |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | Retail POS for store chains (P0: design, no code yet) |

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

⭐ [Star OpenSilk on GitHub](https://github.com/hoanganh8389/open-silk) · [Report an issue](https://github.com/hoanganh8389/excel-to-anything/issues) — Built in the open by the OpenSilk maintainers.

<sub>The 90% figure is a design target, not a measured result.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
