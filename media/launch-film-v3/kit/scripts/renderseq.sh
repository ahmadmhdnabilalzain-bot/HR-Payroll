#!/bin/bash
# Render a composition as an image sequence, find single-frame renderer glitches, re-render those frames alone,
# then encode with the sound.   bash scripts/renderseq.sh <Comp> <out.mp4> [crf]
cd "$(dirname "$0")/.." || exit 1
COMP=$1; DST=$2; CRF=${3:-18}; T=/tmp/claude-0/media/seq/$COMP; mkdir -p "$T/frames"
SC=${SCALE:-1}     # SCALE=2 renders every frame at twice the size and scales down: clean plane edges
O="--browser-executable=/usr/bin/google-chrome --timeout=240000 --log=error --scale=$SC"
DOWN="scale=iw/$SC:ih/$SC:flags=lanczos"
npx remotion render src/index.ts $COMP "$T/frames" --sequence --image-format=jpeg --jpeg-quality=96 --concurrency=${CONC:-3} --muted --props='{"audio":false}' $O >/dev/null 2>"$T/err.txt" || { echo "render failed: $(tail -c 400 $T/err.txt)"; exit 1; }
# MIX=<wav> uses a finished mix (scripts/mix.py) instead of the composition's own sound
if [ -n "$MIX" ]; then cp "$MIX" "$T/sound.wav"; else npx remotion render src/index.ts $COMP "$T/sound.wav" $O >/dev/null 2>>"$T/err.txt" || { echo "sound failed"; exit 1; } fi
PAT=$(ls "$T/frames" | head -1 | sed -E 's/[0-9]+(\.[a-z]+)$/%0'"$(ls "$T/frames" | head -1 | grep -oE '[0-9]+\.' | tr -d . | wc -c | xargs -I{} expr {} - 1)"'d\1/')
enc() { ffmpeg -v error -y -framerate 30 -i "$T/frames/$PAT" -vf "$DOWN" -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p "$T/pic.mp4"; }
for pass in 1 2 3 4 5 6; do
  enc; python3 ../scripts/audit_video.py "$T/pic.mp4" "$T/audit" > "$T/audit.txt"; head -1 "$T/audit.txt"
  BAD=$(grep -oE "^  frame [0-9]+" "$T/audit.txt" | awk '{print $2}'); [ -z "$BAD" ] && break
  for f in $BAD; do
    name=$(printf "$PAT" $f)
    npx remotion still src/index.ts $COMP "$T/frames/$name" --frame=$f --image-format=jpeg --jpeg-quality=96 --props='{"audio":false}' $O >/dev/null 2>&1 && echo "  re-rendered frame $f"
  done
done
ffmpeg -v error -y -framerate 30 -i "$T/frames/$PAT" -i "$T/sound.wav" -vf "$DOWN" -c:v libx264 -preset medium -crf $CRF -pix_fmt yuv420p $( [ -n "$MIX" ] && echo "" || echo "-af alimiter=limit=0.84:attack=2:release=60:level=false,loudnorm=I=-14:TP=-1.5:LRA=11" ) -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart "$DST" && tail -n +1 "$T/audit.txt" | head -12
