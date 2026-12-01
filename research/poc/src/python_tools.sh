#!/bin/sh
# Run LinExcel (lineage) and spreadsheet-auditor (formula audit) on the fixtures, read-only. Used inside python:3.12-slim.
set -e
pip install -q --disable-pip-version-check --root-user-action=ignore linexcel==1.21.1 spreadsheet-auditor==0.4.0 >/dev/null 2>&1
python - <<'PY'
import json, time
from linexcel import analyze
out = {}
for f in ["quotation", "hard", "messy-report"]:
    t = time.perf_counter()
    try:
        r = analyze(f"/fixtures/{f}.xlsx")
        out[f] = {"ms": round((time.perf_counter() - t) * 1000), "stats": r.stats, "warnings": r.warnings[:10]}
    except Exception as e:
        out[f] = {"error": repr(e)[:300]}
json.dump(out, open("/out/linexcel.json", "w"), indent=2, default=str)
PY
for f in quotation hard messy-report; do
  spreadsheet-auditor /fixtures/$f.xlsx --format json --out /out/auditor-$f.json >/dev/null 2>&1 || echo "auditor $f exit $?"
done
echo done
