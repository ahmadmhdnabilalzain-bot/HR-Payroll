#!/bin/bash
# Bring the main film's inputs into the kit: footage clips, voice/music/effects stems, 3D sequences as 24 fps mp4, data.
#   bash scripts/syncmain.sh        (run from kit/)
cd "$(dirname "$0")/.." || exit 1
M=/tmp/claude-0/media/main210
mkdir -p public/footage public/main public/3d/main src/main/data
cp -u ../../footage/higgsfield/*.mp4 public/footage/
cp ../main210/cutlist.json ../main210/vo.json src/main/data/
cp ../reels60/vo.json src/main/data/vo_reels.json; cp ../reels60/cutlist.json src/main/data/cut_reels.json
cp ../../footage/higgsfield/selects.json src/main/data/selects.json
for f in vo/vo_full.wav audio/music.wav audio/sfx.wav; do [ -f "$M/$f" ] && cp "$M/$f" public/main/$(basename $f); done
[ -f /tmp/claude-0/media/reels60/vo/vo_full.wav ] && cp /tmp/claude-0/media/reels60/vo/vo_full.wav public/main/vo_reels.wav
# 3D: frames rendered every 2nd frame at 960x540 -> composite on ink, interpolate to 24 fps, 1920x1080
for s in a c d; do
  d=$M/3d/$s; n=$(ls $d/${s}_*.png 2>/dev/null | wc -l); [ "$n" -lt 8 ] && continue
  [ public/3d/main/$s.mp4 -nt "$(ls -t $d/${s}_*.png | head -1)" ] && continue
  ffmpeg -v error -y -framerate 12 -pattern_type glob -i "$d/${s}_*.png" -f lavfi -i color=c=0x10151c:s=960x540:r=12 \
    -filter_complex "[1][0]overlay=shortest=1:format=auto,scale=1920:1080:flags=lanczos,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,format=yuv420p" \
    -c:v libx264 -crf 12 -g 1 public/3d/main/$s.mp4 && echo "3d $s: $n frames -> $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 public/3d/main/$s.mp4) frames"
done
ls public/main public/3d/main
