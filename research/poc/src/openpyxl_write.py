# Cross-writer fixture: the same kinds of structure written by openpyxl instead of ExcelJS,
# so a reader is not only tested on files written by its own library. Synthetic data.
import json
from datetime import date
from openpyxl import Workbook
from openpyxl.worksheet.table import Table
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.defined_name import DefinedName

wb = Workbook()
items = wb.active
items.title = "Items"
items.append(["Code", "Name", "Price"])
for r in [["00123", "Desk", 1500000], ["00456", "Chair", 450000], ["00789", "Lamp", 235000]]:
    items.append(r)
items.add_table(Table(displayName="tblItems", ref="A1:C4"))

orders = wb.create_sheet("Orders")
orders["A1"] = "Orders, December 2026"
orders.merge_cells("A1:E1")
orders.append([])
orders.append(["Code", "Qty", "Price", "Amount", "Date"])
rows = [["00123", 2], ["00456", 4], ["00789", 3], ["00999", 1]]
for i, (code, qty) in enumerate(rows, start=4):
    orders[f"A{i}"] = code
    orders[f"B{i}"] = qty
    orders[f"C{i}"] = f"=IFERROR(VLOOKUP(A{i},Items!$A$2:$C$4,3,FALSE),0)"
    orders[f"D{i}"] = f"=ROUND(B{i}*C{i}*(1-Params!$B$1),0)"
    orders[f"E{i}"] = date(2026, 12, i)
orders["D9"] = "=SUM(D4:D7)"
dv = DataValidation(type="whole", operator="greaterThan", formula1="0")
orders.add_data_validation(dv)
dv.add("B4:B100")

params = wb.create_sheet("Params")
params["A1"] = "Discount"
params["B1"] = 0.05
params.sheet_state = "hidden"
wb.defined_names["Discount"] = DefinedName("Discount", attr_text="Params!$B$1")

wb.save("/out/crosswriter.xlsx")
# openpyxl writes no cached results: every formula cell has no cache, as in many generated files.
price = {"00123": 1500000, "00456": 450000, "00789": 235000}
cells = {}
total = 0
for i, (code, qty) in enumerate(rows, start=4):
    p = price.get(code, 0)
    amt = round(qty * p * 0.95)
    cells[f"Orders!C{i}"] = p
    cells[f"Orders!D{i}"] = amt
    total += amt
cells["Orders!D9"] = total
gold = {
    "fixture": "crosswriter",
    "note": "Written by openpyxl 3.1.5 (no cached results). Table, merged title, validation, hidden sheet, defined name.",
    "structure": {"sheets": ["Items", "Orders", "Params"], "hidden": ["Params"], "formulas": 9, "validations": 1,
                  "merged": 1, "definedNames": 1, "tables": 1},
    "cells": cells,
    "flags": {"unsupported": [], "risks": ["no cached values: a cache-only reader sees nothing"]},
}
json.dump(gold, open("/out/crosswriter.gold.json", "w"), indent=2)
