#!/bin/bash
# Render full-resolution stills of the reel at the given frames (default: one per scene).
# usage: scripts/stills.sh [frame ...]     output: /tmp/claude-0/media/v3/kitstills/f<frame>.png
cd "$(dirname "$0")/.." || exit 1
OUT=/tmp/claude-0/media/v3/kitstills
mkdir -p "$OUT"
FRAMES=("$@")
if [ ${#FRAMES[@]} -eq 0 ]; then FRAMES=(50 100 175 250 330 372 470 565); fi
for f in "${FRAMES[@]}"; do
  flock /tmp/claude-0/media.lock nice -n 15 npx remotion still src/index.ts KitReel "$OUT/f$f.png" --frame="$f" \
    --browser-executable=/usr/bin/google-chrome --log=error --timeout=90000
done
