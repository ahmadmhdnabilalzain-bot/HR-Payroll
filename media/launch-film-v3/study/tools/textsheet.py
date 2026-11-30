import subprocess, sys, json
from PIL import Image, ImageDraw, ImageFont
R='/tmp/claude-0/media/refs/'
S='/tmp/claude-0/media/v3/study/'
film=sys.argv[1]; out=sys.argv[2]; times=[float(x) for x in sys.argv[3].split(',')]
W,H=640,360
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
cols=3; rows=(len(times)+cols-1)//cols
sh=Image.new('RGB',(cols*W,rows*H),(0,0,0)); d=ImageDraw.Draw(sh)
for k,t in enumerate(times):
    p=S+'frames/_t.png'
    subprocess.run(['nice','-n','15','ffmpeg','-y','-v','error','-ss',str(t),'-i',R+film+'.mp4','-frames:v','1','-vf',f'scale={W}:{H}',p],check=True)
    im=Image.open(p); x=(k%cols)*W; y=(k//cols)*H
    sh.paste(im,(x,y)); d.rectangle([x,y,x+90,y+22],fill=(0,0,0)); d.text((x+3,y+1),f'{t:.2f}s',fill=(0,255,0),font=font)
sh.save(out,quality=85)
