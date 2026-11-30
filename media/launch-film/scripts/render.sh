#!/usr/bin/env bash
# Render the video in muted chunks aligned to scene groups (low priority, under the media lock).
# Output dir: $FILM_OUT (default /tmp/claude-0/media/v2)/chunks/c<N>.mp4
# Usage: bash scripts/render.sh            (all chunks)
#        CHUNKS="1 2" bash scripts/render.sh   (only some; render only what changed)
# Chunks: 0 = S01-S05, 1 = S06-S08, 2 = S09-S10, 3 = S11-S14, 4 = S15-S17
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=${FILM_OUT:-/tmp/claude-0/media/v2}
mkdir -p "$OUT/chunks"
read -r -a R < <(node -e '
const t=require("./src/timeline.json"); const S=Object.fromEntries(t.scenes.map(s=>[s.id,s.startFrame]));
const b=["S01","S06","S09","S11","S15"].map(k=>S[k]); const T=t.totalFrames;
console.log(b.map((s,i)=>`${s}-${(i<4?b[i+1]:T)-1}`).join(" "))')
for i in 0 1 2 3 4; do
  case " ${CHUNKS:-0 1 2 3 4} " in *" $i "*) ;; *) continue;; esac
  echo "chunk $i frames ${R[$i]}"
  flock /tmp/claude-0/media.lock nice -n 19 npx remotion render src/index.ts Film "$OUT/chunks/c$i.mp4" \
    --frames="${R[$i]}" --concurrency=${CONC:-2} --muted --codec=h264 --crf=16 --pixel-format=yuv420p \
    --browser-executable=/usr/bin/google-chrome --log=error
done
