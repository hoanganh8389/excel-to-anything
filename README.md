# Excel to Anything — Start with 90% done

**English** · [Tiếng Việt](README.vi.md)

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — opening talks to developers; the target label moved to the numbers section -->
**One Excel. One working app.**

**Excel is done?**

Maybe not.

Maybe your Excel is already an app.

You just haven't built it yet.

Your workbook already holds the business: the columns are your records, the formulas are your rules, the sheets are your workflow. Excel to Anything reads that logic read-only, writes it down as a business document you confirm, and hands it to [Clone Everything](https://github.com/hoanganh8389/clone-everything) to build the app on Open Backend. You keep the file, the data and the code. The reading part needs no model, so you spend tokens only where the AI adds value, and you go from spreadsheet to a packaged app without rebuilding login, permissions or master data.

Not another spreadsheet.\
Not just a dashboard.\
Real software.

- Keep your data.
- Recover your business rules.
- Build your application.
- Verify the results.
- Own your code.

![Excel.xlsx, your knowledge → Excel to Anything, 90% done → Your App, your software. Start with 90% done. Just add your Excel.](assets/excel-to-anything.png)

<!-- opensilk:campaign:start -->
<p align="center"><a href="https://github.com/hoanganh8389/awesome-kill-saas"><img src="https://raw.githubusercontent.com/hoanganh8389/opensilk-growth/main/brand/kill-saas-now.svg" alt="KILL SAAS NOW. 10 minutes. 90% done. If you want." width="720"></a></p>

**KILL SAAS NOW. 10 minutes. 90% done. If you want.**

**Kill one SaaS. Own your business.**

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [Open Backend](https://github.com/hoanganh8389/open-backend).

**This repo: Your Excel. Your App.**

<sub>Kill means ending a subscription by choice, after you migrate, back up and accept the result. Keep your SaaS if it is the right choice.</sub>
<!-- opensilk:campaign:end -->

<!-- opensilk:value:start -->
> **AI has intelligence. Silks give it experience.**
>
> **Agent Less. Build More.** Why pay AI to solve the same problem twice?
>
> - **Less Rebuilding:** reuse the Open Backend foundation.
> - **Less Rewriting:** reuse capabilities from Open BA.
> - **Less Rediscovery:** reuse business knowledge through Silk Threads.
>
> **This repo — Less Rediscovery:** rules already inside your Excel formulas, recovered and confirmed once.
>
> [Try AgentLess Skill](https://github.com/hoanganh8389/agentless-skill#quick-start) · [Open Backend](https://github.com/hoanganh8389/open-backend) · [Open BA](https://bizcity.vn/open-library/) · [See the benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md)
>
> **Open Backend — An open-source, self-hostable, experience-driven backend for developers and AI agents.** Open Neuralese, our open semantic standard for helping AI agents find and reuse business knowledge and capabilities, is a draft today. Correct books. Your own data.
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:15 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 2: the pain, how Dual Trust helps, the two-axis table (owner 2026-12-08: no internal caveats in the README) -->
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

### Why Dual Trust

AI can build a sales app very fast. But an app that runs is not necessarily correct about stock, debt, cost of goods and profit. So the app built from your workbook stands on two standards: a **technical standard** from Open Backend Core, and a **business standard** from Business Specs (your confirmed business document) and Open-Kế Toán (sales post to a real double-entry ledger).

| Technical Trust (Open Backend Core) | Business Trust (Business Specs + Open-Kế Toán) |
| --- | --- |
| Security | Business standards |
| Data integrity | Correct stock figures |
| Permissions | Correct revenue and expenses |
| Transaction safety | Document traceability |
| Upgradability | Ledger reconciliation |
| System recovery | Accounting controls |
| SelfCheck & SelfFix | Basis for tax reports |

Your app gets both columns from day one: the Open Backend core brings the technical side, and your confirmed business document, the open-ketoan ledger and `verify` (every in-scope output checked against your recalculated workbook) bring the business side. Check by check: [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).

### Every vibe-coding pain, and what Excel to Anything does

| Pain when vibe coding | Value | What Excel to Anything does |
| --- | --- | --- |
| You don't know whether the AI designed the database correctly | [Standard](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Sheets and columns become a business document, then a BusinessSpec on Open Backend entities and shared master data, not an ad-hoc schema. |
| You don't know whether the system has security holes | [Standard](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Roles, permissions and data scope come from the Open Backend core. The workbook is untrusted input: no macros, no external links, no instructions taken from cells. |
| The demo works, then production throws errors | [Trust](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The gate stays closed while a money or identity question is open; acceptance tests and checked Excel outputs become automated tests. |
| You don't know whether the numbers are really correct | [Trust](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | `verify` compares every in-scope app output with the recalculated workbook: `VERIFIED` / `PARTIAL` / `BLOCKED`, with the denominator. |
| You don't know where an error is or how to recover | [Trust](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | `traceability.json` links every `BR-n` / `AT-n` back to `sheet!cell`; the file is hashed and never written, so you can always start again from the original. |
| You build another app, but the data doesn't flow between them | [Continuity](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The app is built by Clone Everything on Open Backend, so it can connect to other Open Backend apps through shared contracts. CRM, inventory and sales → accounting routes: in progress (P6). |
| Every app has its own master data, so you enter everything twice | [Continuity](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Columns that point to items, customers or branches map to shared master data, not to a new list per app. |
| The UI looks good, but staff struggle to use it | [Usability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Screens use Open Backend's shared list, form and detail building blocks; the workflow comes from the status list your team already uses. |
| The more data you have, the slower the software gets | [Scalability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Data moves out of a growing file into PostgreSQL on the Open Backend core; large-scale performance is still being measured. |
| A new feature breaks an old one | [Evolvability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Every rule has an acceptance test and every checked Excel output a parity test; a change must keep them all green. |
| A new AI agent or developer joins and can't understand the system | [Evolvability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The business document, its evidence and the open questions live next to the code, readable by people and any coding agent. |
| The AI keeps rewriting code, burning tokens and time | [Simplicity](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | `inspect` / `profile` / `extract` are deterministic and need no model; the AI writes only the business rules, the rest is reused. |
| Thousands of people rebuild the same features again and again | [Reusability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Excel to Anything adds no framework of its own: it reuses Clone Everything's schemas and the Open Backend kits. |
| You replace SaaS, only to depend on a vibe-coding platform | [Sovereignty](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Any coding agent; no workbook data leaves your machine without your approval. Your file, your database, your code. |

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 3: whole time table from POSITIONING, target label once, measured numbers with date and source -->
## How much time you save

Time to the first working version of the main workflow (real persistence, acceptance tests passing). Excel to Anything is the "One Excel file into an app" row:

| Software | From scratch (estimate) | Open Backend, no skill (target) | Open Backend + skill (target) |
| --- | --- | --- | --- |
| Business accounting | 4–8 weeks | 1–2 weeks | 1–3 days |
| Inventory management | 2–4 weeks | 3–5 days | 4–8 hours |
| Pawn shop | 3–5 weeks | about 1 week | 1–2 days |
| Fashion and clothing store | 3–6 weeks | about 1 week | 1–2 days |
| CRM and customer care | 2–4 weeks | 3–5 days | 4–8 hours |
| One Excel file into an app | 1–2 weeks | 1–2 days | 1–2 hours |
| One business document into a simple app | 1–2 weeks | about 1 day | 10 minutes |

Not included: staff training, initial data entry, bank/tax/shipping integrations, accountant review, server deployment, safety controls before real operations.


<!-- [2026-12-08 05:50 PM Johnny Chu - Chu Hoàng Anh] README-STANDARD — chủ 2026-12-08: bỏ ghi chú nội bộ, câu gây hoài nghi -->
<sub>Targets for a typical scope. "Start with 90% done" is our design target for the reusable foundation. Source and rules: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#numbers-we-may-say-and-how).</sub>

**Measured so far** (with date and source):

- Deterministic steps on seven synthetic workbooks with gold labels, 2026-12-01 ([BENCHMARKS.md](BENCHMARKS.md), raw: [benchmarks/results/2026-12-01.json](benchmarks/results/2026-12-01.json)): structure 7/7 against gold on every workbook, every recalculated formula equal to gold; a 20,000-row, 4.9 MB workbook becomes a 1.3 KB context pack for your agent, `extract` in 2.2 s.
- End to end on the quotation app: `verify` → VERIFIED, 20 outputs in scope = 11 passed + 9 excluded with a reason + 0 failed (same page).
- This repository: `npm test` runs 60 tests, 60 pass (local run, 2026-12-08).
- OpenSilk core trust check: **97 / 100**, 26 of 27 checks pass, measured 2026-12-07 on the [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).
- Time and tokens of an agent against a no-framework baseline: **planned** (ten workbooks, two arms; plan in [BENCHMARKS.md](BENCHMARKS.md)).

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

<sub>D90 and D365 targets. Live status, evidence and all 59 metrics: [Open Backend Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 4: commands that run today -->
## Try it today

You need [Node.js 22.18+](https://nodejs.org) and, for the agent route, a coding agent (Claude Code, Cursor, Codex or Gemini CLI).

```bash
npx skills add hoanganh8389/excel-to-anything                                           # the Agent Skill
npx -y github:hoanganh8389/excel-to-anything extract sales.xlsx --out .excel-to-anything   # or: read the rules out of a workbook, no AI
```

Then ask your agent in one sentence:

```text
Turn sales.xlsx into an app. Read the workbook only,
show me the business document and the open questions before you build anything.
```

The agent reads the workbook read-only and records its SHA-256, writes the profile, evidence, `business-doc.md` and `questions.md` under `.excel-to-anything/<run>/`, waits for your answers, then runs Clone Everything `check` and `spec`, builds on the kit it routes to, and turns every acceptance test and every checked Excel output into an automated test. A ready-made sample to try first: [examples/quotation/](examples/quotation/).

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 5: what already exists, each with its real status and a link -->
## What is already built

Excel to Anything is the input layer only. It does not build a second framework, ledger, CRM or BusinessSpec; it stands on:

- **[Clone Everything](https://github.com/hoanganh8389/clone-everything)**: business document → BusinessSpec (nine contracts) → acceptance tests → app.
- **Open Backend kits**: [agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit), [crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit), [accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit), [erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit), on the Open Backend core (sign-in, master data, documents, workflow and sync are shipped; permissions are partial, see the [capability list](https://github.com/hoanganh8389/open-silk#the-foundation-is-already-built-ai-does-not-rebuild-it)).
- **Community spreadsheet tools**: 24 projects reviewed, 9 run on the same synthetic workbooks ([results](docs/research/poc-results.md)). Proposed: [Formualizer](https://github.com/PSU3D0/formualizer) to recalculate and trace formulas, [SheetJS CE](https://docs.sheetjs.com/) to read cells, [IronCalc](https://github.com/ironcalc/IronCalc) as a second check; audit rules learned from [spreadsheet-auditor](https://github.com/petehottelet/spreadsheet-auditor) and [LinExcel](https://github.com/auspect/linexcel).

### Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| P0 | Research, reuse matrix, license audit, PoC on synthetic workbooks, ADR | PoC done, ADR proposed ([results](docs/research/poc-results.md)) |
| P1 | `inspect` / `profile`: read-only workbook profile | **done** ([notes](docs/phases/P1-inspect.md)) |
| P2 | `extract`: recalculation, lineage, audit, evidence and context pack | **done** ([notes](docs/phases/P2-evidence.md)) |
| P3 | `draft` / `check` / `spec`: business document, questions, gate, Clone Everything bridge | **done** ([notes](docs/phases/P3-handoff.md)) |
| P4 | First vertical slice: quotation workbook → [running app on agent-kit](examples/quotation/app/) | **done** ([notes](docs/phases/P4-first-app.md)) |
| P5 | `migrate` / `verify`: staged import with reconciliation, replay without duplicates, parity gate | **done** ([notes](docs/phases/P5-migrate-verify.md)) |
| P6 | CRM, inventory, sales → accounting routes | in progress: one workbook → several apps ([P6a](docs/phases/P6a-routing.md)) and sales posted to a real open-ketoan ledger ([P6b](docs/phases/P6b-ledger.md), [example](examples/shop/ledger/)) done; CRM identities and duplicates done, writing contacts **blocked** by open-cake ([P6c](docs/phases/P6c-crm.md)) |
| P7 | Fresh-install check, benchmark of the deterministic steps, release 0.2.0 | **done** ([notes](docs/phases/P7-distribution.md)); next: npm publish and the agent benchmark of ten workbooks |

Full plan: [docs/implementation-brief.md](docs/implementation-brief.md).

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 6: skills, each with "use it when" and a sample prompt -->
## Skills that work with it

| Skill | Use it when | Try |
| --- | --- | --- |
| [excel-to-anything](skills/excel-to-anything/SKILL.md) (this repo) | the business lives in a spreadsheet and you want the app (Excel to app) | "Turn sales.xlsx into an app. Show me the business document and the open questions first." |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | you can describe the business on one page; Excel to Anything hands off to it | "Build the app in business-doc.md with the clone-everything skill. Plan first." |
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | all you have is the screens of software you rent | "Rebuild the software in ./screenshots as my own app with the screenshot-to-anything skill." |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | you already built an app with AI and want evidence it can be relied on | "Audit this app with vibe-to-production and show me the gate report." |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | you want every Open Backend skill in your agent at once | `npx skills add hoanganh8389/opensilk-skills` |

<!-- opensilk:ecosystem:start -->
## Open Backend ecosystem

| Repo | Role | Reduces |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Agent Skills catalog and Claude Code plugin marketplace | Less Rewriting |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Proof: reproducible token and cost benchmarks | Less Rediscovery |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Distribution: value statement, keywords, SEO audit | Less Rewriting |
| [open-agent](https://github.com/hoanganh8389/open-agent) | Thin bridge for AI agents: local identity and signed work receipts, no account, no telemetry (experimental) | Less Rewriting |
| [awesome-ke-toan](https://github.com/hoanganh8389/awesome-ke-toan) | AI skills for Vietnamese accounting (retail focus), with tests and evidence | — |
| [awesome-kill-saas](https://github.com/hoanganh8389/awesome-kill-saas) | Executable list: open-source alternatives and recipes to own one SaaS workflow | Less Rediscovery |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Start here: skills + pinned core + `plan/fetch/verify` tool | Less Rebuilding |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: sales, purchasing, inventory, accounting, customers | Less Rebuilding |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Accounting software, or post any app to a real ledger | Less Rediscovery |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: one contact_id across channels, inbox | Less Rebuilding |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | One business document → one app in 10 minutes | Less Rebuilding |
| **excel-to-anything** (this repo) | One Excel → one working app | Less Rediscovery |
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | Screenshots of rented software → your own app | Less Rebuilding |
| [html-to-anything](https://github.com/hoanganh8389/html-to-anything) | A Claude artifact link → a web page that remembers and shares | Less Rewriting |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | The app you built with AI → evidence it is ready for production | Less Rebuilding |
| [agentless-skill](https://github.com/hoanganh8389/agentless-skill) | Decision skill: the simplest safe route first, Open Backend only when needed (experimental) | — |
| [open-backend](https://github.com/hoanganh8389/open-backend) | Open Backend: self-hostable backend for developers and AI agents, with a business framework for accounting-connected business software (`@bizcity/*`) | Less Rebuilding |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) | Less Rediscovery |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) | Less Rediscovery |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | Retail POS for store chains (API skeleton and pricing engine; checkout planned) | Less Rediscovery |
| [open-ba](https://github.com/hoanganh8389/open-ba) | Open BA: open-source business analysis library (business map, playbooks, Silk lookup, daily scoreboard) | Less Rediscovery |
| [tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) | Open BA website: WordPress plugin for bizcity.vn (read-only intake, verified sync, agent API) | Less Rewriting |
| [opensilk-pilot](https://github.com/hoanganh8389/opensilk-pilot) | Pilot: stock transfer between two stores, built with the Business App Starter | Less Rebuilding |

_More projects. More Silks. More experience to inherit._
<!-- opensilk:ecosystem:end -->

## How Excel to app works

Excel is not just data. It is business logic: the columns are your records, the formulas are your rules, the sheets are your workflow. Excel to Anything reads that logic, writes it down as a business document you confirm, and hands it to [Clone Everything](https://github.com/hoanganh8389/clone-everything), which builds the app on the Open Backend foundation (database, permissions, master data, documents, workflow, API, sync).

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

## Read the business out of a workbook, without AI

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

## From workbook to BusinessSpec, with a person in the loop

```bash
e2a="npx -y github:hoanganh8389/excel-to-anything"
$e2a draft sales.xlsx --out .excel-to-anything     # evidence + business-doc.md + questions.md
#   you: replace every <to confirm: …>, answer the money and identity questions
$e2a check .excel-to-anything/<run> --source sales.xlsx   # gate: READY or exit 4 with the reasons
$e2a spec  .excel-to-anything/<run> --source sales.xlsx   # .clone/business-spec.json for Clone Everything
```

The draft only states what the workbook proves: records, the shared lists they point to (item, customer, branch…), the workflow read from a status list, one rule per formula family and one acceptance test per rule, each citing its evidence. What only you know (purpose, roles, who owns a rate) stays `<to confirm: …>`. The gate stays closed while those are open, while a money or identity question has no answer, while a rule has no evidence and is not marked `(new requirement)`, or when the workbook changed since extract. `spec` then calls Clone Everything's own code (pinned) and writes `traceability.json`: every `BR-n` and `AT-n` back to the cells it came from.

**Status:** P1–P4 work. The first app built from a workbook runs: [examples/quotation/app](examples/quotation/app/), a quotation app on the Open Backend core with roles, workflow, the workbook imported through its API and every amount equal to Excel (15 tests on a real Postgres). P5 made the import and the check generic: `migrate` (dry-run, reconciliation, `--apply` through the app's API with one Idempotency-Key per row) and `verify` (every in-scope output of the app against the recalculated workbook, `VERIFIED` / `PARTIAL` / `BLOCKED`). Next: CRM, inventory and sales → accounting routes (P6) ([roadmap](#roadmap)).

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

## License

MIT for this repository. Apps you build also include Open Backend components under their own licenses; check them before you distribute. See [LICENSE](LICENSE).

<!-- opensilk:footer:start -->
---

## [KILL SAAS NOW](https://github.com/hoanganh8389/awesome-kill-saas)

**10 minutes. 90% done. If you want.**

Kill one SaaS. Own your business.

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [Open Backend](https://github.com/hoanganh8389/open-backend).

Start with 90% done. Aim for up to 90% fewer AI tokens.

Tools of the campaign: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend on GitHub](https://github.com/hoanganh8389/open-backend) · [Report an issue](https://github.com/hoanganh8389/excel-to-anything/issues) — Built in the open by the Open Backend maintainers.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
