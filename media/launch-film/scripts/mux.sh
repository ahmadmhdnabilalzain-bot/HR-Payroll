#!/usr/bin/env bash
# Concatenate the muted chunks, normalise the mixed audio to -16 LUFS / true peak -1.5 dBTP (two-pass loudnorm),
# mux to MP4 (H.264 + AAC). Never touches v1. Output: $FILM_OUT/MubinFlow-launch-film-v2.mp4
set -euo pipefail
M=${FILM_OUT:-/tmp/claude-0/media/v2}
NAME=${NAME:-MubinFlow-launch-film-v2}
cd "$M"
rm -f chunks/list.txt
for i in 0 1 2 3 4; do echo "file '$M/chunks/c$i.mp4'" >> chunks/list.txt; done
ffmpeg -v error -y -f concat -safe 0 -i chunks/list.txt -c copy video_all.mp4
VD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 video_all.mp4)
FADE=$(python3 -c "print(round($VD-3.0,2))")
# light limiter first so the AAC encode has headroom, then loudnorm
PRE="alimiter=limit=0.8:attack=5:release=60:level=disabled"
STATS=$(ffmpeg -hide_banner -nostats -i audio/mix.wav -af "$PRE,loudnorm=I=-16:TP=-1.8:LRA=9:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$STATS" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -v error -y -i audio/mix.wav -af "$PRE,loudnorm=I=-16:TP=-1.8:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,afade=t=out:st=$FADE:d=2.8" -ar 48000 audio/final.wav
ffmpeg -v error -y -i video_all.mp4 -i audio/final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t "$VD" -movflags +faststart "$NAME.mp4"
ffmpeg -hide_banner -nostats -i "$NAME.mp4" -af ebur128=peak=true -f null - 2>&1 | tail -12
ls -la "$NAME.mp4"
