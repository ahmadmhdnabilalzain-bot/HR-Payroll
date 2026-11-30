#!/bin/bash
# Render a main-film composition beat by beat (muted chunks, retried), so a failed or late beat is re-rendered alone.
#   bash scripts/rendermain.sh MainWide|MainTall|Reels60 [skip "7 29 32"]     chunks -> /tmp/claude-0/media/main210/chunks/<comp>/
# Then: bash scripts/muxmain.sh <comp>
cd "$(dirname "$0")/.." || exit 1
COMP=$1; SKIP=" ${2:-} "
OUT=/tmp/claude-0/media/main210/chunks/$COMP; mkdir -p "$OUT"
CUT=src/main/data/cutlist.json; [ "$COMP" = Reels60 ] && CUT=src/main/data/cut_reels.json
node -e "const c=require('./$CUT');c.beats.forEach((b,i)=>console.log(i,b.n,Math.round(b.start*24),Math.round((b.start+b.len)*24)-1))" | while read i n s e; do
  case "$SKIP" in *" $n "*) continue;; esac
  out="$OUT/b$(printf %02d $i).mp4"
  [ -s "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render src/index.ts $COMP "$out" --frames=$s-$e --browser-executable=/usr/bin/google-chrome --concurrency=${CONC:-2} --muted \
      --pixel-format=yuv420p --image-format=jpeg --jpeg-quality=95 --crf=14 --props='{"audio":false}' --timeout=240000 --log=error >/dev/null 2>&1 && break
    rm -f "$out"; sleep 2
  done
  [ -s "$out" ] && echo "ok $COMP beat $n ($s-$e)" || echo "FAILED $COMP beat $n"
done
