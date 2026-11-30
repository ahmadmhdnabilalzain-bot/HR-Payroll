#!/bin/bash
# Render the module reels (9:16, sound embedded) one after another, loudness set to -16 LUFS.
#   bash scripts/renderreels.sh "Reel1 Reel2 ..." [version]      -> docs/marketing/video/out/
cd "$(dirname "$0")/.." || exit 1
V=${2:-v1}; OUT=../../../docs/marketing/video/out; TMP=/tmp/claude-0/media/reels/render; mkdir -p "$OUT" "$TMP"
for id in $1; do
  g=$(node -e "console.log(require('./src/main/data/reels.json').find(r=>r.id==='$id').group.replace(/ /g,'-'))")
  raw="$TMP/$id.mp4"; ok=0
  for try in 1 2 3; do
    npx remotion render src/index.ts $id "$raw" --browser-executable=/usr/bin/google-chrome --concurrency=${CONC:-1} \
      --pixel-format=yuv420p --image-format=jpeg --jpeg-quality=95 --crf=18 --timeout=240000 --log=error >/dev/null 2>&1 && ok=1 && break
    sleep 2
  done
  [ $ok = 1 ] || { echo "FAILED $id"; continue; }
  ffmpeg -v error -y -i "$raw" -c:v copy -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart "$OUT/MubinFlow_${id}_${g}_9x16_$V.mp4" && echo "ok $id"
done
