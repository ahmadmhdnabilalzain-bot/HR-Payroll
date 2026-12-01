#!/bin/bash
# One still per shot (40 frames in), for checking the layout before a render.   bash reelsA/stills.sh <Comp> <voDir> <outdir>
cd "$(dirname "$0")/../kit" || exit 1
COMP=$1; OUT=$3; mkdir -p "$OUT"
FR=${FRAMES:-$(python3 -c "
import json,sys;L=json.load(open('src/reelsA/$2/vo.json'))['lines']
print(' '.join(str(int((l['start']-0.45)*30)+48) for l in L))")}
for f in $FR; do npx remotion still src/index.ts $COMP "$OUT/f$(printf %04d $f).jpg" --frame=$f --image-format=jpeg --jpeg-quality=85 --scale=0.5 --props='{"audio":false}' --browser-executable=/usr/bin/google-chrome --log=error >/dev/null 2>&1 || echo "fail $f"; done
python3 - "$OUT" <<'P'
import sys,glob,os
from PIL import Image
o=sys.argv[1]; fs=sorted(glob.glob(o+'/f*.jpg')); 
for i in range(0,len(fs),6):
    ims=[Image.open(f) for f in fs[i:i+6]]; sh=Image.new('RGB',(540*len(ims),960))
    for j,im in enumerate(ims): sh.paste(im,(j*540,0))
    sh.save(f"{o}/sheet{i//6}.jpg",quality=82)
print(len(fs),'stills')
P
