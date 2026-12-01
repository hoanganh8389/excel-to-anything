# Questions about quotation.xlsx

Drafted from the workbook; ordered by impact (money, identity, workflow, other). Answer, then confirm the business document.

| # | Impact | Question | Evidence | Answer |
| --- | --- | --- | --- | --- |
| Q1 | money | A number is typed inside the formula (Quote!C11 = ROUND(C10*0.08,0)). Who owns it, and can it change over time? | EV-003 | Tax is out of scope for this version; it will come from the accounting settings. |
| Q2 | money | When the lookup fails, Excel shows a fallback value instead of an error (Lines[Unit price] = IFERROR(VLOOKUP([Item code],Items!A:C,3,FALSE),0)). What should the app do: refuse, warn, or use that fallback? | EV-006 | Refuse: an item without a price cannot be added. |
| Q3 | money | Is this always the rule? Lines[Amount] = ROUND([Qty]*[Unit price]*(1-[Discount]),0) | EV-007 | Yes. |
| Q4 | identity | Who uses this workbook, and who may see or change which rows (own, branch, all)? |  | Salesperson: own quotations; sales manager: all. |
| Q5 | other | Sheet "Items" is hidden. Is it reference data the app must keep (price list, parameters), or scratch work? |  | Reference data: the price list. |
| Q6 | other | A number is typed inside the formula (Quote[Valid until] = [Date]+15). Who owns it, and can it change over time? | EV-001 | Default 15 days; the salesperson may set another date. |
| Q7 | other | When the lookup fails, Excel shows a fallback value instead of an error (Lines[Item name] = IFERROR(VLOOKUP([Item code],Items!A:C,2,FALSE),"")). What should the app do: refuse, warn, or use that fallback? | EV-005 | Same as Q2. |
