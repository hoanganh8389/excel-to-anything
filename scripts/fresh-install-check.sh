#!/usr/bin/env bash
# What a new user does, from nothing: clone, install, test, run the CLI through npx from GitHub, install the skill.
# Optional real back ends: TEST_DATABASE_URL (Postgres for the quotation app), LEDGER_SERVER + LEDGER_API_KEY (a disposable open-ketoan).
#   bash scripts/fresh-install-check.sh [git-ref]        (default: main)
set -uo pipefail
REF="${1:-main}"
REPO=https://github.com/hoanganh8389/excel-to-anything.git
WORK=$(mktemp -d)
E2A="npx -y github:hoanganh8389/excel-to-anything#$REF"
declare -a RESULTS
step() { local name="$1"; shift; local out; out=$("$@" 2>&1); local code=$?; RESULTS+=("$( [ $code -eq 0 ] && echo PASS || echo FAIL ) | $name"); [ $code -eq 0 ] || { echo "---- $name failed:"; echo "$out" | tail -15; }; }

echo "work dir: $WORK  ref: $REF  node: $(node -v)"
step "clone"                              git clone -q --depth 1 --branch "$REF" "$REPO" "$WORK/repo"
step "npm ci"                             bash -c "cd '$WORK/repo' && npm ci --no-audit --no-fund"
step "npm test (core)"                    bash -c "cd '$WORK/repo' && npm test"
step "examples: shop ledger (offline)"    bash -c "cd '$WORK/repo' && npm run test:examples"

mkdir -p "$WORK/user" && cp "$WORK/repo/research/poc/fixtures/quotation.xlsx" "$WORK/repo/tests/fixtures/shop.xlsx" "$WORK/repo/tests/fixtures/crm.xlsx" "$WORK/user/"
cd "$WORK/user"
step "npx inspect"                        $E2A inspect quotation.xlsx
step "npx extract"                        $E2A extract quotation.xlsx --out runs
step "npx draft (gate closed until answers)" bash -c "$E2A draft quotation.xlsx --out runs2 >/dev/null && ! $E2A check runs2/* >/dev/null"
step "npx draft --routing (3 apps)"       $E2A draft shop.xlsx --out runs3 --routing "$WORK/repo/examples/shop/routing-plan.json"
step "npx migrate dry-run (CRM identities)" bash -c "$E2A draft crm.xlsx --out runs4 >/dev/null; $E2A migrate runs4/* --plan '$WORK/repo/examples/crm/migration-plan.json' --source crm.xlsx"
step "npx refuses a non-workbook (exit 3)" bash -c "echo hello > notes.xlsx; $E2A inspect notes.xlsx; test \$? -eq 3"
step "skill install (npx skills add)"     bash -c "mkdir -p proj && cd proj && npx -y skills add hoanganh8389/excel-to-anything -y </dev/null >/dev/null 2>&1; find . -path '*excel-to-anything*' -name SKILL.md | grep -q ."

cd "$WORK/repo"
step "quotation spec reproduced"          node examples/quotation/app/spec/make-spec.ts
if [ -n "${TEST_DATABASE_URL:-}" ]; then
  step "quotation app on Postgres"        bash -c "cd examples/quotation/app && npm ci --no-audit --no-fund >/dev/null && TEST_DATABASE_URL='$TEST_DATABASE_URL' npm test"
else RESULTS+=("SKIP | quotation app on Postgres (set TEST_DATABASE_URL)"); fi
if [ -n "${LEDGER_SERVER:-}" ] && [ -n "${LEDGER_API_KEY:-}" ]; then
  step "shop sales on a real open-ketoan" bash -c "node --test --no-warnings --test-concurrency=1 examples/shop/ledger/test/ledger.test.ts"
else RESULTS+=("SKIP | shop sales on a real open-ketoan (set LEDGER_SERVER, LEDGER_API_KEY)"); fi

echo; echo "RESULT | STEP"; printf '%s\n' "${RESULTS[@]}"
rm -rf "$WORK"
printf '%s\n' "${RESULTS[@]}" | grep -q '^FAIL' && exit 1 || exit 0
