# Shop: one workbook, three apps

[`tests/fixtures/shop.xlsx`](../../tests/fixtures/shop.xlsx) is a synthetic shop workbook: products, purchases, sales, stock and daily cash. In Excel the stock sheet and the cash sheet read the sales sheet directly. As apps, each sheet has one owner and the others learn about sales through events.

```bash
e2a="npx -y github:hoanganh8389/excel-to-anything"
$e2a draft shop.xlsx --out .excel-to-anything --routing routing-plan.json
```

```text
3 app(s) from one workbook
  Shop Sales             → opensilk-erp-kit          apps/shop-sales/business-doc.md
  Shop Inventory         → opensilk-erp-kit          apps/shop-inventory/business-doc.md
  Shop Accounting        → opensilk-accounting-kit   apps/shop-accounting/business-doc.md
```

| App | Owns | Publishes | Consumes |
| --- | --- | --- | --- |
| Shop Sales | Sales, Products (item master) | `sales.invoice.issued` | |
| Shop Inventory | Purchases, Stock (report) | `inventory.receipt.posted` | `sales.invoice.issued` → issue the sold quantities |
| Shop Accounting | Cash | | both → through the open-ketoan ledger intake |

Remove the `consumes` of Shop Inventory and `draft` refuses: `Stock[Out] reads Sales[Qty], Sales[Product code], owned by Shop Sales: consume an event from Shop Sales instead of reading its table`. Each `apps/<app>/` folder then goes through `check` and `spec` like a single app.

The accounting side runs against a real ledger: [ledger/](ledger/) sends the sales to open-ketoan through its intake and checks the cash per day against the workbook.
