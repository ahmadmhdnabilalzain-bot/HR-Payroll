#!/bin/bash
# Render the 20 s kit reel with the system Chrome (concurrency 1) in 50-frame chunks, each retried up to 6 times, then join.
# Why chunks: on this machine Chrome's GPU process sometimes dies mid-render (the page reloads and Remotion stops with a
# delayRender timeout, or ffmpeg's pipe breaks). The render is deterministic, so a retried chunk yields the same frames.
# usage: scripts/reel.sh [out.mp4]
cd "$(dirname "$0")/.." || exit 1
OUT=${1:-/tmp/claude-0/media/v3/kit-reel.mp4}
TOTAL=600; STEP=50
TMP=$(mktemp -d /tmp/claude-0/media/v3/reelparts.XXXX)
: > "$TMP/list.txt"
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  part=$(printf "%s/part-%04d.mp4" "$TMP" "$a")
  ok=0
  for attempt in 1 2 3 4 5 6; do
    if flock /tmp/claude-0/media.lock nice -n 15 npx remotion render src/index.ts KitReel "$part" --frames=$a-$b \
        --browser-executable=/usr/bin/google-chrome --concurrency=1 --timeout=60000 --log=error \
        --codec=h264 --crf=16 --muted --pixel-format=yuv420p --image-format=jpeg --jpeg-quality=100 >/dev/null 2>&1; then
      ok=1; break
    fi
    echo "chunk $a-$b attempt $attempt failed"
  done
  [ $ok -eq 1 ] || { echo "chunk $a-$b failed"; exit 1; }
  echo "chunk $a-$b ok"
  echo "file '$part'" >> "$TMP/list.txt"
done
ffmpeg -y -v error -f concat -safe 0 -i "$TMP/list.txt" -c copy "$OUT" && echo "done: $OUT"
