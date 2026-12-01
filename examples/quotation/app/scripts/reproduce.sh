#!/usr/bin/env bash
# Rebuild the whole slice from the workbook on a clean machine: spec, database, app, import, tests.
# Needs Node >= 22.18 and Docker. Run from examples/quotation/app.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd ../../.. && npm install --no-audit --no-fund)                 # excel-to-anything itself
npm install --no-audit --no-fund                                    # the app (open-silk v0.7.0 release tarballs)
node spec/make-spec.ts                                              # workbook -> draft -> owner's answers -> check -> spec
docker rm -f quotation-repro-pg >/dev/null 2>&1 || true
docker run -d --name quotation-repro-pg -e POSTGRES_USER=e2a -e POSTGRES_PASSWORD=e2a -p 127.0.0.1:55433:5432 postgres:16-alpine >/dev/null
until docker exec quotation-repro-pg pg_isready -U e2a >/dev/null 2>&1; do sleep 1; done
RUN=$(mktemp -d) && node ../../../cli.ts draft ../../../research/poc/fixtures/quotation.xlsx --out "$RUN" >/dev/null
RUN=$(ls -d "$RUN"/*/) && node --input-type=module -e "const m = await import('./spec/make-spec.ts'); m.ownerAnswers(process.argv[1])" "$RUN"
node ../../../cli.ts spec "$RUN" --source ../../../research/poc/fixtures/quotation.xlsx
node ../../../cli.ts migrate "$RUN" --plan migration-plan.json --source ../../../research/poc/fixtures/quotation.xlsx   # dry-run reconciliation
TEST_DATABASE_URL=postgres://e2a:e2a@127.0.0.1:55433/postgres npm test
docker rm -f quotation-repro-pg >/dev/null
