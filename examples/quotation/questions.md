# Questions for the quotation workbook (answered)

Asked in order of impact. Each points to its evidence. Answers are the owner's, recorded before the build.

| # | Question | Evidence | Answer → where it went |
| --- | --- | --- | --- |
| Q1 | When an item code is missing from `Items`, `Lines!E` becomes price 0. Should such a line be allowed? | EV-004 | No. A quotation cannot be sent with an unpriced item → BR-4, AT-4 |
| Q2 | VAT 8% is typed in `Quote!C11`. Who owns the tax rate? | EV-006 | Accounting settings → BR-6, AT-6 |
| Q3 | Customers are typed by name. Use the shared customer list instead? | EV-007 | Yes, partner master data; names are matched once at import, then by ID |
| Q4 | Status values Draft / Sent / Won / Lost: can a lost quote be reopened? | EV-008 | No; create a new quotation → workflow without lost → sent |
| Q5 | Discount up to 30% is validated. Does anyone approve large discounts? | EV-005 | Sales manager above 10% → BR-2 |
| Q6 | Valid until = date + 15. Always 15 days? | EV-009 | Default 15, salesperson may change → BR-5 |
| Q7 | Who sees which quotes? | none in the workbook | Salesperson: own; manager: branch; admin: all → Users and roles |
