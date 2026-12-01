# License audit (P0)

Read on 2026-12-01 through the GitHub license API and the LICENSE file at the default-branch commit listed. npm / PyPI license fields were checked for the packages actually installed in the PoC. This is an engineering screen, not legal advice; recheck at the commit you pin before shipping.

## Runtime candidates (could ship with Excel to Anything)

| Project | Pinned | License | Ship? | Obligations / risk |
| --- | --- | --- | --- | --- |
| Formualizer (`formualizer` npm 0.16.0) | `PSU3D0/formualizer@c4e9e7db05b8` | MIT OR Apache-2.0 (npm), repo LICENSE-MIT + LICENSE-APACHE | yes | keep notices; WASM binary ships prebuilt |
| IronCalc (`@ironcalc/nodejs` 0.9.1) | `ironcalc/IronCalc@ee4aceaa7cf9` | MIT OR Apache-2.0 | yes (optional) | native addon per platform; keep notices |
| SheetJS CE (`xlsx` 0.20.3 from cdn.sheetjs.com) | `SheetJS/sheetjs@3f44ddd99c70` | Apache-2.0 | yes | install from the official CDN, not the stale npm `xlsx@0.18.5` (old advisories); NOTICE |
| ExcelJS 4.4.0 | `exceljs/exceljs@5bed18b45e82` | MIT | research only | last push 2025-01-21; crashes on tables written by openpyxl (see poc-results) |
| HyperFormula 3.5.0 | `handsontable/hyperformula@187dfa1660fa` | GPL-3.0-only or commercial | **no** | GPLv3 would bind the whole CLI; commercial key otherwise |
| fast-formula-parser 1.0.19 | `LesterLyu/fast-formula-parser@ed38a50f759c` | MIT | no | coverage gaps (rejected on results) |

## Python tools (optional adapters, run in a container)

| Project | Pinned | License | Use |
| --- | --- | --- | --- |
| openpyxl 3.1.5 | PyPI | MIT | cross-check reader in research |
| LinExcel 1.21.1 | `auspect/linexcel@467740698507` | MIT AND Apache-2.0 AND BSD-3-Clause AND ISC (PyPI expression) | learn / optional adapter (depends on Formualizer) |
| spreadsheet-auditor 0.4.0 | `petehottelet/spreadsheet-auditor@9930ae779c68` | MIT | optional adapter for audit findings |
| ks-xlsx-parser 0.2.1 | `Daerkle/ks-xlsx-parser@f8dfde6605f9` | MIT | not tested yet |
| knowledgestack/excel-parser | `@e513763cc359` | MIT | not on PyPI; not tested yet |
| pycel | `dgorissen/pycel@bc0ccf464e9f` | GPL-3.0 | no |
| formulas | `vinci1it2000/formulas@0b14f8f61fcc` | EUPL-1.1 | no (copyleft, not needed) |
| xlcalculator | `bradbase/xlcalculator@0a187c97f017` | MIT, parts under other licenses (tokenizer / parser) | not needed |
| oletools | `decalage2/oletools@ec10260989db` | BSD-2-Clause, third-party folder separate | later, static macro analysis only |

## Learn-only (no code reuse)

| Project | Pinned | License | Note |
| --- | --- | --- | --- |
| agent-spreadsheet | `PSU3D0/agent-spreadsheet@91c50571c67e` | Apache-2.0 | tool surface for agents, built on Formualizer |
| Sheetsmith | `arkulinskis/sheetsmith@bb2f45112da7` | **none found** | no license file: read for ideas only, copy nothing |
| Excel Lineage | `simonhylau/excel-lineage@ffd5fd7f26c4` | **none found** | same |
| Rust Anything | `erkamyaman/rust-anything@63d9199d0571` | Apache-2.0 | verification method (record, diff, gate) |
| REA | `morluto/rea@6d2404983fbc` | MIT | skill + CLI distribution pattern |

## Benchmarks and corpora

| Project | Pinned | License | Note |
| --- | --- | --- | --- |
| xlsx-corpus-bench | `witanlabs/xlsx-corpus-bench@e4198c6e2629` | Apache-2.0 (code) | check each workbook's source rights before use |
| GRID spreadsheet-benchmark | `GRID-is/spreadsheet-benchmark@7b6278e39e38` | Apache-2.0 | method for "did it really recalculate" |
| SpreadsheetBench | `RUCKBReasoning/SpreadsheetBench@49b73a94775f` | CC BY-SA 4.0 (README), no LICENSE file | share-alike: do not mix into our fixtures |
| Microsoft Auto-Formula | `microsoft/Auto-Formula@230a27c9e767` | MIT, **archived** | data rights of the corpora it cites to check separately |

## OpenSilk side

The kits pin open-silk `v0.7.0` (`c99c03dae647`), license **GPL-2.0-or-later**; open-ketoan and open-cake are also GPL-2.0-or-later per the Clone Everything README. Excel to Anything itself stays MIT because it does not include or link that code: it hands a business document to Clone Everything. An app built on the kits is a combined work with GPL code; the README says so and does not promise MIT apps.
