#!/bin/bash
# Render a reel: sequence, audit, re-render of flagged frames, encode with the finished mix. Falls back to the kit's
# resume script when the first pass stops early (the font wait timed out near frame 1490 twice on this machine).
#   bash reelsB/tools/render.sh Reel4 [scale]        (run from media/launch-film-v3)
R=$1; SC=${2:-1}; O=/tmp/claude-0/media/rb/$R; N=$(python3 -c "import json;print(json.load(open('reelsB/$R/vo.json'))['totalFrames'])")
cd kit || exit 1
SCALE=$SC MIX=$O/mix.wav CONC=${CONC:-2} bash scripts/renderseq.sh RB-$R $O/${R}_s$SC.mp4 16 > $O/render_s$SC.log 2>&1
grep -q "render failed" $O/render_s$SC.log && SCALE=$SC MIX=$O/mix.wav CONC=${CONC:-2} bash scripts/resumeseq.sh RB-$R $O/${R}_s$SC.mp4 $N >> $O/render_s$SC.log 2>&1
echo finished >> $O/render_s$SC.log
