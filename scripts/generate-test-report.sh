#!/usr/bin/env bash
# Runs the backend and frontend test suites with coverage and writes the
# combined, unedited output to docs/test-report.md.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPORT="$ROOT/docs/test-report.md"
strip() { sed 's/\x1b\[[0-9;]*m//g'; }

server_out="$(cd "$ROOT/server" && npx jest --coverage --verbose 2>&1 | strip)"
client_out="$(cd "$ROOT/client" && npx vitest run --coverage --reporter=verbose 2>&1 | strip)"

{
  echo "# Test Report"
  echo
  echo "Generated on $(date -u '+%Y-%m-%d %H:%M UTC') by \`scripts/generate-test-report.sh\`."
  echo
  echo "| Suite | Result | Statements | Branches | Functions | Lines |"
  echo "|---|---|---|---|---|---|"
  for side in server client; do
    out_var="${side}_out"; out="${!out_var}"
    tests="$(echo "$out" | grep -E '^\s*Tests:? ' | tail -1 | sed -E 's/^\s*Tests:?\s+//')"
    pct() { echo "$out" | grep -E "^$1\s*:" | sed -E 's/.*: ([0-9.]+%).*/\1/'; }
    echo "| ${side^} | $tests | $(pct Statements) | $(pct Branches) | $(pct Functions) | $(pct Lines) |"
  done
  echo
  echo "## Backend (Jest + Supertest + mongodb-memory-server)"
  echo
  echo '```text'
  echo "$server_out"
  echo '```'
  echo
  echo "## Frontend (Vitest + Testing Library)"
  echo
  echo '```text'
  echo "$client_out"
  echo '```'
} > "$REPORT"

echo "Wrote $REPORT"
