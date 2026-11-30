#!/usr/bin/env bash
# Render stills for frame QA: bash scripts/stills.sh <label> <frame> [<frame> ...]  -> /tmp/claude-0/media/v2/qa/<label>_<frame>.png
set -euo pipefail
cd "$(dirname "$0")/.."
L=$1; shift
for fr in "$@"; do
  flock /tmp/claude-0/media.lock nice -n 10 npx remotion still src/index.ts Film "/tmp/claude-0/media/v2/qa/${L}_${fr}.png" --frame="$fr" \
    --browser-executable=/usr/bin/google-chrome --log=error --scale=${SCALE:-0.5}
done
