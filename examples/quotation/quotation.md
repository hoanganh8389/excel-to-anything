# Synthetic workbook: quotation.xlsx

All names, items and amounts are invented. This file writes the workbook out cell by cell so the example
runs without a binary file. A real run reads the `.xlsx` read-only and records its SHA-256.

## Sheet `Quote` (one quote per sheet copy in the original habit; header cells)

| Cell | Value / formula | Notes |
| --- | --- | --- |
| A1 | `QUOTATION` | title |
| B3 | `Q-0001` | quote number, typed by the salesperson |
| B4 | `Demo Customer Co.` | customer name, typed (no customer code) |
| B5 | `2026-12-01` | quote date |
| B6 | `=B5+15` | valid until |
| B7 | `Draft` | status, data validation list: Draft, Sent, Won, Lost |
| B8 | `Alice` | salesperson |
| C10 | `=SUMIFS(Lines!F:F,Lines!A:A,B3)` | quote total |
| C11 | `=ROUND(C10*0.08,0)` | VAT 8%, hard-coded rate |
| C12 | `=C10+C11` | total incl. VAT |

## Sheet `Lines`

| Col | Header (row 1) | Rows 2..500 |
| --- | --- | --- |
| A | Quote no | typed, e.g. `Q-0001` |
| B | Item code | typed, leading zeros kept (`00123`) |
| C | Item name | `=IFERROR(VLOOKUP(B2,Items!A:C,2,FALSE),"")` |
| D | Qty | number > 0 (data validation: whole number ≥ 1) |
| E | Unit price | `=IFERROR(VLOOKUP(B2,Items!A:C,3,FALSE),0)` |
| F | Amount | `=ROUND(D2*E2*(1-G2),0)` |
| G | Discount | decimal, data validation between 0 and 0.3 |

Sample rows: `Q-0001, 00123, Desk, 2, 1500000, 3000000, 0` and `Q-0001, 00456, Chair, 4, 450000, 1620000, 0.1`.
Cached `Quote!C10` = 4620000, `C11` = 369600, `C12` = 4989600.

## Sheet `Items` (hidden)

| A Item code | B Name | C Unit price |
| --- | --- | --- |
| 00123 | Desk | 1500000 |
| 00456 | Chair | 450000 |

## What an inspection reports

- 3 sheets, 1 hidden (`Items`). 2 tables: `Lines` (source records), `Items` (price list).
- Formula families: `Lines!F2:F500` one family (R1C1 `=ROUND(RC[-2]*RC[-1]*(1-RC[1]),0)`), `C2:C500` and `E2:E500` lookups.
- Risk: `E` falls back to price 0 when the item is missing (`IFERROR(…,0)`): a lookup for money must not default; becomes a question.
- Risk: VAT rate 8% hard-coded in `Quote!C11`: tax rates are owned by the accounting side; becomes a question.
- Customer is free text: identity must come from master data (partner), not the name.
- Nothing unsupported: no macros, no external links, no volatile functions.
