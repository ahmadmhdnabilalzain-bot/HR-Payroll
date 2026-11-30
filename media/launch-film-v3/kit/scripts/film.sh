#!/bin/bash
# Final render of the Film composition: 100-frame chunks, concurrency 1, muted, each chunk retried (Chrome's GPU
# process dies intermittently on this machine). Output chunks in $FILM_OUT/chunks (default /tmp/claude-0/media/v3).
# usage: flock /tmp/claude-0/media.lock nice -n 19 bash scripts/film.sh [scale]     scale 1 = 1920x1080 (default), 0.25 = 480x270 check
cd "$(dirname "$0")/.." || exit 1
M=${FILM_OUT:-/tmp/claude-0/media/v3}
SCALE=${1:-1}
mkdir -p "$M/chunks"
TOTAL=$(node -e "console.log(Math.round(require('./src/film/vo.json').total*30))")
CH=100
i=0
for ((s=0; s<TOTAL; s+=CH)); do
  e=$((s+CH-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1))
  out="$M/chunks/c$(printf %02d $i).mp4"
  if [ ! -s "$out" ]; then
    for try in 1 2 3; do
      npx remotion render src/index.ts Film "$out" --frames=$s-$e --scale=$SCALE --fps=30 \
        --browser-executable=/usr/bin/google-chrome --concurrency=1 --muted --pixel-format=yuv420p \
        --image-format=jpeg --jpeg-quality=100 --log=error && break
      rm -f "$out"; sleep 3
    done
  fi
  i=$((i+1))
done
ls "$M/chunks" | wc -l
