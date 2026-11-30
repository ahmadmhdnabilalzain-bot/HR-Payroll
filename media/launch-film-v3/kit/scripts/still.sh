#!/bin/bash
# usage: scripts/still.sh <CompositionId> <frame> [out.png]
cd "$(dirname "$0")/.." || exit 1
OUT=${3:-/tmp/claude-0/media/v3/kitstills/$1-$2.png}
mkdir -p "$(dirname "$OUT")"
flock /tmp/claude-0/media.lock nice -n 15 npx remotion still src/index.ts "$1" "$OUT" --frame="$2" \
  --browser-executable=/usr/bin/google-chrome --log=error --timeout=90000 --image-format=png
