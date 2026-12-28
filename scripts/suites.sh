#!/usr/bin/env bash
# Run every browser suite (test/browser.mjs and test/*-browser.mjs) against one copy of the site,
# one suite at a time, and print one line per suite.
#
#   scripts/suites.sh <base-url> <outdir> [suite ...]
#
#   base-url  the served site, ending in a slash: http://127.0.0.1:8000/ or the live Pages URL
#   outdir    logs go to <outdir>/<suite>.log, screenshots to <outdir>/shots/
#   suite     optional: only these suites (names without .mjs, e.g. browser parts-browser fit-browser)
#
# Environment:
#   SUITE_RUNNER  command put in front of each suite. Default: "lighttest --browser --" when
#                 lighttest is on the PATH (one browser at a time on a shared machine), else nothing.
#   NODE_PATH     where Playwright is installed. If unset and Playwright cannot be found, the
#                 sibling checkout ../anywhere-store/node_modules is tried.
#
# Special cases: plotter-browser tests the tool page (<base>src/tools/plotter/); phone-browser
# gets every picture course from src/courses/index.js; leak-browser and fit-browser cover all
# courses. Exit status is non-zero when any suite fails.
set -uo pipefail
[[ $# -ge 2 ]] || { sed -n '2,20p' "$0"; exit 64; }
base=$1; out=$2; shift 2
repo=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$out/shots"
out=$(cd "$out" && pwd)
cd "$repo"

if [[ -z "${SUITE_RUNNER+x}" ]]; then
  if command -v lighttest >/dev/null; then SUITE_RUNNER="lighttest --browser --"; else SUITE_RUNNER=""; fi
fi
if ! node -e "require.resolve('playwright')" >/dev/null 2>&1; then
  if [[ -z "${NODE_PATH:-}" && -d "$repo/../anywhere-store/node_modules/playwright" ]]; then
    export NODE_PATH=$(cd "$repo/../anywhere-store/node_modules" && pwd)
  fi
fi

if [[ $# -gt 0 ]]; then suites=("$@"); else
  suites=()
  for f in test/browser.mjs test/*-browser.mjs; do suites+=("$(basename "$f" .mjs)"); done
fi
visual=$(node --input-type=module -e "import('$repo/src/courses/index.js').then((m) => console.log(m.COURSES.filter((c) => c.kind === 'visual').map((c) => c.id).join(' ')))")

status=0
for s in "${suites[@]}"; do
  args=("$base" "$out/shots")
  case "$s" in
    plotter-browser) args=("${base}src/tools/plotter/" "$out/shots") ;;
    phone-browser) read -ra ids <<< "$visual"; args+=("${ids[@]}") ;;
  esac
  # shellcheck disable=SC2086
  $SUITE_RUNNER node "test/$s.mjs" "${args[@]}" > "$out/$s.log" 2>&1
  code=$?
  fails=$(grep -c '^FAIL' "$out/$s.log")
  summary=$(grep -E '[0-9]+ passed' "$out/$s.log" | tail -1)
  echo "$s: ${summary:-no summary} (exit $code, $fails FAIL)"
  [[ $code -eq 0 && $fails -eq 0 ]] || status=1
done
exit $status
