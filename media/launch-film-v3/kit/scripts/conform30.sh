#!/bin/bash
# Conform the 24 fps footage to 30 fps at normal speed with optical-flow interpolation (no speed change).
#   bash scripts/conform30.sh [clip names...]     -> public/f30i/<clip>.mp4
cd "$(dirname "$0")/.." || exit 1
mkdir -p public/f30i
L="$*"; [ -z "$L" ] && L=$(python3 -c "import json;print(' '.join(sorted({v['file'][:-4] for v in json.load(open('../../footage/higgsfield/selects.json')).values() if isinstance(v,dict) and 'file' in v})))" 2>/dev/null)
for c in $L; do
  [ -s public/f30i/$c.mp4 ] && continue
  ffmpeg -v error -y -i ../../footage/higgsfield/$c.mp4 -an -vf "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" -c:v libx264 -crf 12 -g 1 -pix_fmt yuv420p public/f30i/$c.mp4 && echo "ok $c"
done
