# Step 3: business document and questions

Write `business-doc.md` in the Clone Everything format (Purpose, Users and roles, Master data, Records, Workflow, Business rules, Reports, Integrations, Acceptance tests, Out of scope). Template: `clone-everything new` or `templates/business-doc.md` in the clone-everything repository.

## From workbook to document

| In the workbook | In the document |
| --- | --- |
| Source table (rows typed by people) | a record; columns become fields |
| Lookup into another table (`VLOOKUP`, `XLOOKUP`, `INDEX/MATCH`) | a reference field; if the target is customers, suppliers, items, employees or branches, it is master data, not a new record |
| Formula family that computes a stored value | a business rule `BR-n` |
| Data validation (list, range) | a rule, or workflow states if it is a status column |
| Report sheet (pivot, `SUMIFS` grid) | a report, not a record |
| Hard-coded rate, price or account | a setting or master data owned elsewhere; ask who owns it |

State what the evidence proves and nothing more. A status column with four values suggests a workflow; the transitions, who may make them and what they trigger are questions.

Each `BR-n` ends with its evidence, e.g. `(EV-001, Lines!F2:F500)` in `excel-evidence.json`, not in the document text when it would break the Clone Everything parser.

## Acceptance tests from Excel

For each rule, one `AT-n` using numbers from the workbook (synthetic or approved), e.g. cached `Lines!F2 = 3,000,000` becomes "Given 2 desks at 1,500,000 with no discount … then the amount is 3,000,000 (BR-1)". Add a boundary case where the rule has one (discount 30% vs 35%).

## questions.md

Order by impact: money and tax first, identity and permissions next, then workflow, then labels. One line per question with the evidence id and what changes depending on the answer. Ask what the workbook cannot show: who may see and change what, approvals, what happens after a state change, opening balances, units and rounding.

Never fill a gap to make the document pass `check`. An unanswered critical question blocks the build.
