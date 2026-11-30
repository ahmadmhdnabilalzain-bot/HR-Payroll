#!/usr/bin/env bash
# Concatenate the muted chunks, set the mix to -16 LUFS integrated with a fixed gain plus a true-peak limiter
# (no dynamic loudnorm, so nothing pumps), mux to MP4 (H.264 + AAC), then measure the MP4 itself.
# Never touches v1. Output: $FILM_OUT/$NAME.mp4
set -euo pipefail
M=${FILM_OUT:-/tmp/claude-0/media/v2}
NAME=${NAME:-MubinFlow-launch-film-v2}
cd "$M"
rm -f chunks/list.txt
for i in 0 1 2 3 4; do echo "file '$M/chunks/c$i.mp4'" >> chunks/list.txt; done
ffmpeg -v error -y -f concat -safe 0 -i chunks/list.txt -c copy video_all.mp4
VD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 video_all.mp4)
FADE=$(python3 -c "print(round($VD-3.0,2))")
meas() { ffmpeg -hide_banner -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{i=$2} /True peak/{g=1} g&&/Peak:/{p=$2} END{print i, p}'; }
read -r I0 _ < <(meas audio/mix.wav)
GAIN=$(python3 -c "print(round(-16-($I0),2))")
for pass in 1 2; do
  ffmpeg -v error -y -i audio/mix.wav -af "volume=${GAIN}dB,alimiter=limit=0.80:attack=3:release=120:level=disabled,afade=t=out:st=$FADE:d=2.8" -ar 48000 audio/final.wav
  ffmpeg -v error -y -i video_all.mp4 -i audio/final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t "$VD" -movflags +faststart "$NAME.mp4"
  read -r I1 P1 < <(meas "$NAME.mp4")
  echo "pass $pass: integrated $I1 LUFS, true peak $P1 dBFS (gain ${GAIN} dB)"
  GAIN=$(python3 -c "print(round($GAIN+(-16-($I1)),2))")
done
ls -la "$NAME.mp4"
