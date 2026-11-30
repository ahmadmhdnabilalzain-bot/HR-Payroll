#!/usr/bin/env bash
# Concatenate the muted chunks, mix voice + bed to -16 LUFS (fixed gain + true-peak limiter, no pumping),
# mux to MP4 (H.264 + AAC), measure the MP4. Voice stays its own stem in $FILM_OUT/vo/vo_full.wav.
set -euo pipefail
M=${FILM_OUT:-/tmp/claude-0/media/v3}
NAME=${NAME:-MubinFlow-launch-film-v3}
cd "$M"
ls chunks/c*.mp4 | sort -V | sed "s|^|file '$M/|; s|\$|'|" > chunks/list.txt
ffmpeg -v error -y -f concat -safe 0 -i chunks/list.txt -c copy video_all.mp4
VD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 video_all.mp4)
FADE=$(python3 -c "print(round($VD-3.0,2))")
meas() { ffmpeg -hide_banner -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{i=$2} /True peak/{g=1} g&&/Peak:/{p=$2} END{print i, p}'; }
read -r I0 _ < <(meas audio/mix_preview.wav)
GAIN=$(python3 -c "print(round(-16-($I0),2))")
for pass in 1 2; do
  ffmpeg -v error -y -i audio/mix_preview.wav -af "volume=${GAIN}dB,alimiter=limit=0.80:attack=3:release=120:level=disabled,afade=t=out:st=$FADE:d=2.8" -ar 48000 audio/final.wav
  ffmpeg -v error -y -i video_all.mp4 -i audio/final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t "$VD" -movflags +faststart "$NAME.mp4"
  read -r I1 P1 < <(meas "$NAME.mp4")
  echo "pass $pass: integrated $I1 LUFS, true peak $P1 dBFS (gain ${GAIN} dB)"
  GAIN=$(python3 -c "print(round($GAIN+(-16-($I1)),2))")
done
ls -la "$NAME.mp4"
