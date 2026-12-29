#!/usr/bin/env bash
# Thin wrapper kept for older release scripts. The real runner is scripts/test.mjs:
#   npm run test:course -- <id>   npm run test:framework   npm run test:all   npm run test:live -- <id>
#
#   scripts/suites.sh <base-url> <outdir> [name ...]
#
#   base-url  the served site, ending in a slash (a local server or the live Pages URL)
#   outdir    logs go to <outdir>/, screenshots to <outdir>/shots/
#   name      optional. A course id or an old suite name:
#               <id> or <id>-browser                    -> that course (own suites + fit/leak/phone/export)
#               browser, platform-browser, landing-...  -> the framework suites
#               fit-browser, leak-browser, phone-browser -> ignored (part of every course run)
#             No names = everything (test:all), without the unit tests.
#
# Environment: REPO=<worktree> tests that checkout's runner. Exit status is non-zero on any FAIL
# or when the run is over its time budget.
set -uo pipefail
[[ $# -ge 2 ]] || { sed -n '2,17p' "$0"; exit 64; }
base=$1; out=$2; shift 2
repo=${REPO:-$(cd "$(dirname "$0")/.." && pwd)}
cd "$repo" || exit 1
mkdir -p "$out"
common=(--base "$base" --out "$out" --shots "$out/shots" --no-unit)
if [[ $# -eq 0 ]]; then exec node scripts/test.mjs all "${common[@]}"; fi

known=" $(node --input-type=module -e "import('$repo/src/courses/index.js').then((m) => console.log([...m.COURSES, ...m.DEV_COURSES].map((c) => c.id).join(' ')))") "
courses=() framework=0
for n in "$@"; do
  id=${n%-browser}
  case "$n" in
    fit-browser|leak-browser|phone-browser) ;;
    *) if [[ "$known" == *" $id "* ]]; then courses+=("$id"); else framework=1; fi ;;
  esac
done
status=0
if [[ ${#courses[@]} -gt 0 ]]; then node scripts/test.mjs course "${courses[@]}" "${common[@]}" || status=1; fi
if [[ $framework -eq 1 ]]; then node scripts/test.mjs framework "${common[@]}" || status=1; fi
exit $status
