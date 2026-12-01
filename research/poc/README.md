# P0 proof of concept

Research only: nothing here ships. Results: [docs/research/poc-results.md](../../docs/research/poc-results.md).

```bash
cd research/poc
npm install                                   # pinned versions, devDependencies only
npm run fixtures                              # writes fixtures/*.xlsx + *.gold.json (synthetic)
npm run evaluators                            # 3 runs per engine × fixture → out/evaluators.{json,md}
npm run readers                               # → out/readers.{json,md}
node --no-warnings src/bench-whole-column.mjs # → out/whole-column.json (MAX_IRONCALC=1000 for the slow case)
```

With Docker (optional, Python tools, workbook mounted read-only):

```bash
# cross-writer fixture written by openpyxl
docker run --rm -v "$PWD/fixtures:/out" -v "$PWD/src:/src:ro" python:3.12-slim \
  sh -c "pip install -q openpyxl==3.1.5 && python /src/openpyxl_write.py"
# openpyxl structure reader → out/openpyxl.json (read by npm run readers)
docker run --rm -v "$PWD/fixtures:/fixtures:ro" -v "$PWD/src:/src:ro" python:3.12-slim \
  sh -c "pip install -q openpyxl==3.1.5 && python /src/openpyxl_read.py" > out/openpyxl.json
# LinExcel + spreadsheet-auditor → out/linexcel.json, out/auditor-*.json
docker run --rm -v "$PWD/fixtures:/fixtures:ro" -v "$PWD/out:/out" -v "$PWD/src:/src:ro" python:3.12-slim sh /src/python_tools.sh
```

On Git Bash for Windows prefix `docker` with `MSYS_NO_PATHCONV=1` and use `D:/…` paths.

| File | Purpose |
| --- | --- |
| `src/make-fixtures.mjs` | synthetic workbooks and gold values (business arithmetic, no engine) |
| `src/eval-one.mjs` | one engine on one fixture in its own process |
| `src/run-evaluators.mjs`, `src/run-readers.mjs` | the comparison tables |
| `src/bench-whole-column.mjs` | whole-column `VLOOKUP` scaling |
| `src/openpyxl_*.py`, `src/python_tools.sh` | Python cross-checks |

`fixtures/large.xlsx` is not committed (650 KB); `npm run fixtures` recreates it byte-for-byte equivalent in content.
