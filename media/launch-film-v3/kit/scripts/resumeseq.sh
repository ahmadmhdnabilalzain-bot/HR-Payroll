#!/bin/bash
# Resume a supersampled sequence render: render only the frames that are missing or still at the old size, then
# audit, re-render flagged frames alone, and encode.   SCALE=2 MIX=<wav> bash scripts/resumeseq.sh <Comp> <out.mp4> <total frames>
cd "$(dirname "$0")/.." || exit 1
COMP=$1; DST=$2; TOTAL=$3; SC=${SCALE:-1}; T=/tmp/claude-0/media/seq/$COMP
O="--browser-executable=/usr/bin/google-chrome --timeout=600000 --log=error --scale=$SC"; DOWN="scale=iw/$SC:ih/$SC:flags=lanczos"
for round in 1 2 3 4; do
  R=$(python3 - "$T/frames" "$TOTAL" "$SC" <<'PY'
import sys, os
from PIL import Image
d, n, sc = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]); want = None; miss = []
for i in range(n):
    p = f"{d}/element-{i:04d}.jpeg"
    try: ok = Image.open(p).size[0] in (int(1920 * sc), int(1080 * sc))
    except Exception: ok = False
    if not ok: miss.append(i)
r = []; 
for i in miss:
    if r and i == r[-1][1] + 1: r[-1][1] = i
    else: r.append([i, i])
print(" ".join(f"{a}-{b}" for a, b in r))
PY
)
  [ -z "$R" ] && break
  echo "round $round: rendering $R"
  for r in $R; do npx remotion render src/index.ts $COMP "$T/frames" --sequence --frames=$r --image-format=jpeg --jpeg-quality=96 --concurrency=${CONC:-2} --muted --props='{"audio":false}' $O >/dev/null 2>>"$T/err.txt" || echo "  range $r failed"; done
done
for pass in 1 2 3 4 5 6; do
  ffmpeg -v error -y -framerate 30 -i "$T/frames/element-%04d.jpeg" -vf "$DOWN" -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p "$T/pic.mp4"
  python3 ../scripts/audit_video.py "$T/pic.mp4" "$T/audit" > "$T/audit.txt" 2>/dev/null; head -1 "$T/audit.txt"
  BAD=$(grep -oE "^  frame [0-9]+" "$T/audit.txt" | awk '{print $2}' | sort -un); [ -z "$BAD" ] && break
  for f in $BAD; do npx remotion still src/index.ts $COMP "$T/frames/element-$(printf %04d $f).jpeg" --frame=$f --image-format=jpeg --jpeg-quality=96 --props='{"audio":false}' $O >/dev/null 2>&1; done
done
cp "$T/pic.mp4" "$DST" && echo "picture: $DST"
