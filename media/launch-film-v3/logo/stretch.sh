#!/bin/bash
# The approved sting sound (logo/sound.py, commit a87f068d) with its reveal segment 18 % slower, pitch unchanged,
# to match the picture; the three notes stay on their visual beats.   bash logo/stretch.sh   (after python3 -I logo/sound.py)
cd "$(dirname "$0")/../kit/public/main" || exit 1
cp sting.wav sting_approved.wav; cp bug.wav bug_approved.wav
ffmpeg -v error -y -i sting_approved.wav -filter_complex "[0]atrim=0:0.8,asetpts=PTS-STARTPTS[a];[0]atrim=0.8:2.3,asetpts=PTS-STARTPTS,atempo=0.847458[b];[0]atrim=2.3:5,asetpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=0:a=1,atrim=0:5,afade=t=out:st=4.6:d=0.4[o]" -map "[o]" -ar 48000 sting.wav
ffmpeg -v error -y -i bug_approved.wav -filter_complex "[0]atrim=0:0.6,asetpts=PTS-STARTPTS,atempo=0.847458[b];[0]atrim=0.6:1.5,asetpts=PTS-STARTPTS[c];[b][c]concat=n=2:v=0:a=1,atrim=0:1.5,afade=t=out:st=1.3:d=0.2[o]" -map "[o]" -ar 48000 bug.wav
