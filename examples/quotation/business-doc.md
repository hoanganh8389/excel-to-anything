# App: Quotations

<!-- Generated from examples/quotation/quotation.md (synthetic) and confirmed in questions.md.
     Evidence for each rule is in evidence.json. -->

## Purpose

Salespeople prepare quotations for customers, send them, and record whether they were won or lost. Replaces one Excel file per quote and the hidden price sheet.

## Users and roles

- Salesperson: creates and sends their own quotations, marks their own quotations won or lost
- Sales manager: sees and edits all quotations in their branch, approves discounts above 10%
- Admin: manages everything

## Master data

- partner (customers)
- item (products with a price)
- employee
- branch

## Records

- Quotation: number, customer (partner), quote date, valid until, status, salesperson (employee), total, tax amount, total with tax
- Quotation line: quotation, item (item), quantity, unit price, discount, amount

## Workflow

- Quotation: draft -> sent [guard: BR-4] [action: notify the customer]
- Quotation: sent -> won
- Quotation: sent -> lost

## Business rules

- BR-1: Line amount = quantity × unit price × (1 − discount), rounded to whole đồng.
- BR-2: Discount is between 0% and 30%; above 10% needs a sales manager's approval.
- BR-3: Quotation total = sum of its line amounts.
- BR-4: A quotation can be sent only when it has at least one line and every item has a price.
- BR-5: Valid until = quote date + 15 days unless the salesperson sets another date.
- BR-6: The tax rate comes from the accounting settings, never typed on the quotation.

## Reports

- Quotations by status: count and total per status, grouped by salesperson and month
- Win rate: won / (won + lost) per salesperson

## Integrations

- publishes sales.quotation.won: when a quotation is marked won, so an order can be created

## Acceptance tests

- AT-1: Given 2 desks at 1,500,000 with no discount, when the line is saved, then the amount is 3,000,000 (BR-1).
- AT-2: Given a discount of 35%, when the line is saved, then it is rejected (BR-2).
- AT-3: Given lines of 3,000,000 and 1,620,000, when the quotation is saved, then the total is 4,620,000 (BR-3).
- AT-4: Given a quotation with an item that has no price, when the salesperson sends it, then sending is refused (BR-4).
- AT-5: Given a quote date of 2026-12-01, when the quotation is created, then valid until is 2026-12-16 (BR-5).
- AT-6: Given a tax rate of 8% in the accounting settings, when the total is 4,620,000, then the tax amount is 369,600 (BR-6).

## Out of scope

- Converting a won quotation into a sales order (done by the sales app that consumes sales.quotation.won)
- Printing and emailing the PDF
