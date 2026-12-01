# App: Quotation

<!-- Drafted by excel-to-anything from quotation.xlsx (sha256 86e606645ba20618…).
     Facts come from the workbook; each rule names its evidence (EV-n in excel-evidence.json).
     Replace every "<to confirm: …>" with the answer, then run: excel-to-anything check <run folder> -->

## Purpose

Salespeople prepare quotations from the price list, send them and record whether they were won or lost. Replaces one workbook per quotation and the hidden price sheet.

## Users and roles

<!-- "their own …" = sees only own records; "their branch" = branch scope; otherwise everything. -->
- Salesperson: creates, edits and sends their own quotations
- Sales manager: sees and edits every quotation and maintains the price list

## Master data

<!-- Shared lists OpenSilk Core already owns: reference them, never recreate them. -->
- item (from Items: Item code, Name, Unit price)

## Records

<!-- One line per thing the app keeps, fields after the colon. "field (item)" points to master data. -->
- Lines: Quote no, Item code (item), Item name, Qty, Unit price, Amount, Discount
- Quote: Quote no, Date, Valid until, Status

## Workflow

<!-- States read from a list validation; the order and the allowed moves are a question for the user. -->
- Quote: Draft -> Sent -> Won -> Lost

## Business rules

- BR-1: Quote[Valid until] = [Date]+15 (EV-001)
- BR-2: Quote!C10 = SUMIFS(Lines[Amount],Lines[Quote no],[Quote no]) (EV-002)
- BR-5: Lines[Item name] = IFERROR(VLOOKUP([Item code],Items!A:C,2,FALSE),"") (EV-005)
- BR-6: Lines[Unit price] = the price of the item in the price list; an item without a price cannot be added (EV-006)
- BR-7: Lines[Amount] = ROUND([Qty]*[Unit price]*(1-[Discount]),0) (EV-007)
- BR-8: Lines[Discount] must be decimal between 0 and 0.3 (EV-009)

## Acceptance tests

<!-- One per rule. Expected values come from the workbook rows (parity), checked again after the build. -->
- AT-1: Given the rows of the workbook (1 checked), when the app computes Quote[Valid until], then every value equals the workbook's recalculated value (BR-1).
- AT-2: Given the rows of the workbook (1 checked), when the app computes Quote!C10, then every value equals the workbook's recalculated value (BR-2).
- AT-5: Given the rows of the workbook (6 checked), when the app computes Lines[Item name], then every value equals the workbook's recalculated value (BR-5).
- AT-6: Given the rows of the workbook (6 checked), when the app computes Lines[Unit price], then every value equals the workbook's recalculated value (BR-6).
- AT-7: Given the rows of the workbook (6 checked), when the app computes Lines[Amount], then every value equals the workbook's recalculated value (BR-7).
- AT-8: Given a value that breaks "decimal between 0 and 0.3", when it is saved in Lines[Discount], then it is rejected (BR-8).

## Out of scope

- Tax (8% typed in Quote!C11) and the total with tax (Quote!C12): later, through the accounting kit (EV-003, EV-004)

- Anything the workbook does not show (printing, e-mail, imports from other systems) until the user asks for it
