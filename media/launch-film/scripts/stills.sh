#!/usr/bin/env bash
# Usage: scripts/stills.sh 120 300 ...   -> /tmp/claude-0/media/stills/f<frame>.png (half size)
# Renders each frame as a still. Heavy: runs under the media lock.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=/tmp/claude-0/media/stills
mkdir -p "$OUT"
for f in "$@"; do
  flock /tmp/claude-0/media.lock nice -n 19 npx remotion still src/index.ts Film "$OUT/f$f.png" \
    --frame="$f" --scale=0.5 --browser-executable=/usr/bin/google-chrome >/dev/null 2>"$OUT/err.log" || { echo "fail $f"; tail -5 "$OUT/err.log"; }
done
echo done
