#!/bin/bash
# Render the module reels (9:16) beat by beat (muted chunks, retried), then the sound alone, then join at -16 LUFS.
#   bash scripts/renderreels.sh "Reel1 Reel2 ..." [version]      -> docs/marketing/video/out/
cd "$(dirname "$0")/.." || exit 1
V=${2:-v1}; OUT=../../../docs/marketing/video/out; mkdir -p "$OUT"
R="npx remotion render src/index.ts"; O="--browser-executable=/usr/bin/google-chrome --timeout=240000 --log=error"
for id in $1; do
  g=$(node -e "console.log(require('./src/main/data/reels.json').find(r=>r.id==='$id').group.replace(/ /g,'-'))")
  T=/tmp/claude-0/media/reels/chunks/$id; mkdir -p "$T"; : > "$T/list.txt"; bad=0
  while read i s e; do
    c="$T/b$(printf %02d $i).mp4"; echo "file '$c'" >> "$T/list.txt"
    [ -s "$c" ] && continue
    for try in 1 2 3; do
      $R $id "$c" --frames=$s-$e --concurrency=${CONC:-1} --muted --pixel-format=yuv420p --image-format=jpeg --jpeg-quality=95 --crf=16 --props='{"audio":false}' $O >/dev/null 2>"$T/err.txt" && break
      sleep 2
    done
    [ -s "$c" ] || { echo "FAILED $id beat $i: $(tail -c 300 $T/err.txt)"; bad=1; }
  done < <(node -e "require('./src/main/data/reels.json').find(r=>r.id==='$id').beats.forEach((b,i)=>console.log(i,Math.round(b.start*24),Math.round((b.start+b.len)*24)-1))")
  [ $bad = 1 ] && continue
  $R $id "$T/sound.wav" $O >/dev/null 2>"$T/err.txt" || { echo "FAILED $id sound: $(tail -c 300 $T/err.txt)"; continue; }
  ffmpeg -v error -y -f concat -safe 0 -i "$T/list.txt" -i "$T/sound.wav" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT/MubinFlow_${id}_${g}_9x16_$V.mp4" && echo "ok $id"
done
