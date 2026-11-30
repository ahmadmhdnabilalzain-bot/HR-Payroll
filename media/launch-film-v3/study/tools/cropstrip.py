import subprocess, sys, os, shutil
from PIL import Image, ImageDraw, ImageFont
R='/tmp/claude-0/media/refs/'
S='/tmp/claude-0/media/v3/study/'
# args: film out start_frame n_frames fps cropx cropy cropw croph tile_w cols [step]
film,out=sys.argv[1],sys.argv[2]
f0=int(sys.argv[3]); n=int(sys.argv[4]); fps=float(sys.argv[5])
cx,cy,cw,ch=[float(x) for x in sys.argv[6:10]]
tw=int(sys.argv[10]); cols=int(sys.argv[11]); step=int(sys.argv[12]) if len(sys.argv)>12 else 1
th=int(tw*(ch*720)/(cw*1280))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
frames=list(range(f0,f0+n,step))
rows=(len(frames)+cols-1)//cols
sh=Image.new('RGB',(cols*tw,rows*th),(0,0,0)); d=ImageDraw.Draw(sh)
for k,fr in enumerate(frames):
    p=S+'frames/_c.png'
    t=fr/fps
    crop=f'crop={int(cw*1280)}:{int(ch*720)}:{int(cx*1280)}:{int(cy*720)},scale={tw}:{th}'
    subprocess.run(['nice','-n','15','ffmpeg','-y','-v','error','-ss',f'{t:.4f}','-i',R+film+'.mp4','-frames:v','1','-vf',crop,p],check=True)
    im=Image.open(p); x=(k%cols)*tw; y=(k//cols)*th
    sh.paste(im,(x,y)); d.rectangle([x,y,x+60,y+15],fill=(0,0,0)); d.text((x+2,y),f'f{fr}',fill=(0,255,0),font=font)
sh.save(out,quality=85)
