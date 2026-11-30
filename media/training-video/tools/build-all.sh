#!/bin/bash
# Phase 2 driver: voice, record, mix, compose for every chapter, then join.
# Usage: tools/build-all.sh [chapter-id ...]     (default: all, in order)
# Prerequisite: the app is built (pnpm --filter @payroll/web build) and
# served on :4431 (cd apps/web && pnpm exec vite preview --port 4431 --strictPort).
# Each stage takes the shared lock and runs niced; timings go to $TV_WORK/timings.log.
set -euo pipefail
cd "$(dirname "$0")/.."
WORK="${TV_WORK:-/tmp/claude-0/media/tv}"
mkdir -p "$WORK"
ids=("$@")
if [ ${#ids[@]} -eq 0 ]; then
  read -r -a ids <<< "$(node -e 'console.log(JSON.parse(require("fs").readFileSync("chapters.json")).chapters.map(c=>c.id).join(" "))')"
fi
run() { flock /tmp/claude-0/media.lock nice -n 19 "$@"; }
stamp() { local t0=$SECONDS; "$@"; echo "$((SECONDS - t0))s  $*" >> "$WORK/timings.log"; }
node tools/dump-steps.mjs "${ids[@]}"
for id in "${ids[@]}"; do
  stamp run python3 -I tools/tts.py "$id"
  stamp run node tools/walk.mjs "$id" record
  stamp run python3 -I tools/mix.py "$id"
  stamp run node tools/compose.mjs "$id" --burn
done
if [ $# -eq 0 ]; then stamp node tools/join.mjs; fi
