#!/bin/bash
# Usage: tools/probe.sh <video.mp4> <outdir> <t1> <t2> ...
# Extracts one PNG per timestamp (for looking at legibility) and prints
# the integrated loudness, true peak and stream facts.
set -euo pipefail
v="$1"; d="$2"; shift 2
mkdir -p "$d"
for t in "$@"; do
  ffmpeg -hide_banner -loglevel error -y -ss "$t" -i "$v" -frames:v 1 "$d/t${t}.png"
done
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of csv=p=0 "$v"
ffmpeg -hide_banner -nostats -i "$v" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):" | tail -3
