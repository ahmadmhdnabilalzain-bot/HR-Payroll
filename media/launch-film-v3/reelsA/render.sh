#!/bin/bash
# Render a reel as an image sequence in short ranges (a single pass over four minutes hits the renderer's timeout),
# audit it, re-render flagged frames alone, then encode with the finished mix. After kit/scripts/renderseq.sh.
#   bash reelsA/render.sh <Comp> <frames> <mix.wav> <out.mp4> [crf]        SCALE=2 for the final, CONC=n, CHUNK=n
cd "$(dirname "$0")/../kit" || exit 1
COMP=$1; TOTAL=$2; MIX=$3; DST=$4; CRF=${5:-16}; SC=${SCALE:-1}; CH=${CHUNK:-300}
T=/tmp/claude-0/media/seq/$COMP-s$SC; mkdir -p "$T/frames"
O="--browser-executable=/usr/bin/google-chrome --timeout=240000 --log=error --scale=$SC"
PAD=$(python3 -c "print(len(str($TOTAL-1)))"); PAT="element-%0${PAD}d.jpeg"
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  [ -s "$T/frames/$(printf "$PAT" $b)" ] && [ -s "$T/frames/$(printf "$PAT" $a)" ] && continue      # resume: ranges already rendered are kept
  for try in 1 2 3; do
    npx remotion render src/index.ts $COMP "$T/frames" --sequence --frames=$a-$b --image-format=jpeg --jpeg-quality=96 --concurrency=${CONC:-3} --muted --props='{"audio":false}' $O >/dev/null 2>"$T/err.txt" && break
    echo "  range $a-$b try $try failed: $(tail -c 200 $T/err.txt | tr '\n' ' ')"
  done
done
python3 - "$T/frames" $PAD <<'P'   # each range pads its numbers to its own width: give every frame the same width
import os,re,sys
d,pad=sys.argv[1],int(sys.argv[2])
for f in os.listdir(d):
    n=int(re.findall(r"(\d+)\.jpeg$",f)[0]); g=f"element-{n:0{pad}d}.jpeg"
    if g!=f: os.replace(os.path.join(d,f),os.path.join(d,g))
P
N=$(ls "$T/frames" | wc -l); [ "$N" -ne "$TOTAL" ] && { echo "frames $N of $TOTAL"; ls "$T/frames" | head -2; exit 1; }
DOWN="scale=iw/$SC:ih/$SC:flags=lanczos"
enc() { ffmpeg -v error -y -framerate 30 -i "$T/frames/$PAT" -vf "$DOWN" -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p "$T/pic.mp4"; }
for pass in 1 2 3 4 5; do
  enc; python3 ../scripts/audit_video.py "$T/pic.mp4" "$T/audit" > "$T/audit.txt"; head -1 "$T/audit.txt"
  BAD=$(grep -oE "^  frame [0-9]+" "$T/audit.txt" | awk '{print $2}' | sort -u); [ -z "$BAD" ] && break
  [ -n "$KEEP" ] && break
  for f in $BAD; do
    npx remotion still src/index.ts $COMP "$T/frames/$(printf "$PAT" $f)" --frame=$f --image-format=jpeg --jpeg-quality=96 --props='{"audio":false}' $O >/dev/null 2>&1 && echo "  re-rendered frame $f"
  done
done
ffmpeg -v error -y -framerate 30 -i "$T/frames/$PAT" -i "$MIX" -vf "$DOWN" -c:v libx264 -preset medium -crf $CRF -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart "$DST" && cat "$T/audit.txt" | head -14
