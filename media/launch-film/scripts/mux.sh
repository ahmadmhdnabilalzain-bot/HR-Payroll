#!/usr/bin/env bash
# Concatenate the muted video chunks, normalise the mixed audio to -16 LUFS (two-pass), mux to MP4.
set -euo pipefail
M=/tmp/claude-0/media
cd "$M"
rm -f chunks/list.txt
for f in chunks/c0.mp4 chunks/c1.mp4 chunks/c2.mp4 chunks/c3.mp4; do echo "file '$M/$f'" >> chunks/list.txt; done
ffmpeg -v error -y -f concat -safe 0 -i chunks/list.txt -c copy video_all.mp4
# pass 1
STATS=$(ffmpeg -hide_banner -nostats -i audio/mix.wav -af loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
echo "$STATS"
g() { echo "$STATS" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -v error -y -i audio/mix.wav -af "loudnorm=I=-16:TP=-1.5:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,afade=t=out:st=202.2:d=2.6" -ar 48000 audio/final.wav
VD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 video_all.mp4)
ffmpeg -v error -y -i video_all.mp4 -i audio/final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t "$VD" -movflags +faststart MubinFlow-launch-film.mp4
ls -la MubinFlow-launch-film.mp4
