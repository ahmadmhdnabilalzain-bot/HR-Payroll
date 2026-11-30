#!/usr/bin/env bash
# Full render: video in 4 muted chunks (low priority, one at a time under the media lock),
# audio mixed separately in ffmpeg, then muxed. Output: /tmp/claude-0/media/MubinFlow-launch-film.mp4
# Usage: bash scripts/render.sh            (all chunks)
#        CHUNKS="1 2" bash scripts/render.sh   (only some)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=/tmp/claude-0/media
mkdir -p "$OUT/chunks"
TOTAL=$(node -e 'console.log(require("./src/timeline.json").totalFrames)')
N=4
PER=$(( (TOTAL + N - 1) / N ))
for i in $(seq 0 $((N-1))); do
  case " ${CHUNKS:-0 1 2 3} " in *" $i "*) ;; *) continue;; esac
  A=$(( i * PER )); B=$(( (i+1) * PER - 1 )); [ $B -ge $TOTAL ] && B=$((TOTAL-1))
  echo "chunk $i frames $A-$B"
  flock /tmp/claude-0/media.lock nice -n 19 npx remotion render src/index.ts Film "$OUT/chunks/c$i.mp4" \
    --frames="$A-$B" --concurrency=2 --muted --codec=h264 --crf=16 --pixel-format=yuv420p \
    --browser-executable=/usr/bin/google-chrome --log=error
done
