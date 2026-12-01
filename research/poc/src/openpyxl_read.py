# Structure exposed by openpyxl (read-only, never saves). Run inside Docker: see README.
import json, time, sys
from openpyxl import load_workbook

out = []
for f in ["quotation", "inventory", "messy-report", "hard", "large"]:
    t0 = time.perf_counter()
    wb = load_workbook(f"/fixtures/{f}.xlsx", read_only=False, data_only=False)
    formulas = sum(1 for ws in wb.worksheets for row in ws.iter_rows() for c in row if c.data_type == "f")
    got = {
        "sheets": wb.sheetnames,
        "hidden": [ws.title for ws in wb.worksheets if ws.sheet_state != "visible"],
        "formulas": formulas,
        "validations": sum(len(ws.data_validations.dataValidation) for ws in wb.worksheets),
        "merged": sum(len(ws.merged_cells.ranges) for ws in wb.worksheets),
        "definedNames": len(list(wb.defined_names.keys())) if hasattr(wb.defined_names, "keys") else len(wb.defined_names.definedName),
        "tables": sum(len(ws.tables) for ws in wb.worksheets),
    }
    if f == "quotation":
        got["leadingZero"] = wb["Lines"]["B2"].value == "00123"
    out.append({"fixture": f, "ms": round((time.perf_counter() - t0) * 1000, 1), "got": got})
json.dump(out, sys.stdout, indent=2)
