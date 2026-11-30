#!/bin/bash
# Join the beat chunks and add the sound: voice, music and effects stay separate stems; the mix is -16 LUFS.
#   bash scripts/muxmain.sh MainWide|MainTall|Reels60 <output.mp4>
cd "$(dirname "$0")/.." || exit 1
COMP=$1; DST=$2; M=/tmp/claude-0/media/main210; C=$M/chunks/$COMP
ls $C/b*.mp4 | sort | sed "s/^/file '/;s/$/'/" > $C/list.txt
ffmpeg -v error -y -f concat -safe 0 -i $C/list.txt -c copy $C/picture.mp4 || exit 1
if [ "$COMP" = Reels60 ]; then
  ffmpeg -v error -y -i public/main/vo_reels.wav -ss 129.5 -t 58 -i public/main/music.wav -filter_complex "[0]aresample=48000,apad=whole_dur=58,volume=1.0[v];[1]afade=t=in:d=1,volume=0.85[m];[v][m]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" -map "[a]" -ar 48000 -t 58 $C/mix.wav
else
  ffmpeg -v error -y -i public/main/vo_full.wav -i public/main/music.wav -i public/main/sfx.wav -filter_complex "[0]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=1.0[v];[1]volume=0.85[m];[2]volume=0.9[s];[v][m][s]amix=inputs=3:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" -map "[a]" -ar 48000 $C/mix.wav
fi
ffmpeg -v error -y -i $C/picture.mp4 -i $C/mix.wav -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest "$DST" && ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$DST"
