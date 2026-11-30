"""mp4tools.py <mp4> <out_prefix> sheet f0 f1 [cols] [step] [tw]   : native-frame contact sheet
   mp4tools.py <mp4> <out_prefix> flicker                         : flicker / tile-seam report
"""
import sys, subprocess, numpy as np, cv2, json
from PIL import Image, ImageDraw, ImageFont
mp4,pref,cmd=sys.argv[1:4]
W,H=480,270
p=subprocess.Popen(['nice','-n','15','ffmpeg','-v','error','-i',mp4,'-vf',f'scale={W}:{H}:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
a=np.frombuffer(p.stdout.read(),np.uint8).reshape(-1,H,W,3); p.wait()
print('frames',len(a))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12)
if cmd=='sheet':
    f0,f1=int(sys.argv[4]),int(sys.argv[5]); cols=int(sys.argv[6]) if len(sys.argv)>6 else 8; step=int(sys.argv[7]) if len(sys.argv)>7 else 1; tw=int(sys.argv[8]) if len(sys.argv)>8 else 192
    th=int(tw*9/16); idx=list(range(f0,min(f1,len(a)-1)+1,step)); rows=(len(idx)+cols-1)//cols
    sh=Image.new('RGB',(cols*tw,rows*th)); d=ImageDraw.Draw(sh)
    for k,i in enumerate(idx):
        t=Image.fromarray(a[i]).resize((tw,th),Image.BILINEAR); x=(k%cols)*tw; y=(k//cols)*th
        sh.paste(t,(x,y)); d.rectangle([x,y,x+34,y+13],fill=(0,0,0)); d.text((x+1,y),str(i),fill=(0,255,0),font=font)
    sh.save(pref+'.jpg',quality=84)
elif cmd=='flicker':
    g=a.astype(np.float32).mean(3)
    n=len(g)
    d=np.array([np.abs(g[i]-g[i-1]).mean() for i in range(1,n)])
    # pop: frame i differs from both neighbours while neighbours match each other
    pops=[]
    for i in range(1,n-1):
        dab=np.abs(g[i]-g[i-1]).mean(); dbc=np.abs(g[i+1]-g[i]).mean(); dac=np.abs(g[i+1]-g[i-1]).mean()
        if dab>3 and dbc>3 and dac<0.45*min(dab,dbc): pops.append((i,round(float(dab),2),round(float(dbc),2),round(float(dac),2)))
    # luma jumps
    L=g.mean((1,2)); dl=np.abs(np.diff(L))
    # tile seams: strong straight vertical/horizontal edges present in one frame but not in neighbours at tile boundaries (multiples of 64/128 at full-res => 1/4 scale of 480 = 16,32..)
    seams=[]
    for i in range(1,n-1):
        for ax in (0,1):
            prof=np.abs(np.diff(g[i],axis=ax)).mean(1-ax)  # edge strength along axis
            ref=np.abs(np.diff(g[i-1],axis=ax)).mean(1-ax)
            ex=prof-ref
            k=int(np.argmax(ex))
            if ex[k]>6 and (k+1)%8==0: seams.append((i,'x' if ax==1 else 'y',k+1,round(float(ex[k]),1)))
    res=dict(n=int(n),mean_step=float(d.mean()),max_step=float(d.max()),big_steps=[(int(i+1),round(float(d[i]),1)) for i in np.argsort(-d)[:12]],pops=pops,luma_jumps=[(int(i+1),round(float(dl[i]),1)) for i in np.argsort(-dl)[:8]],seam_candidates=seams[:20])
    json.dump(res,open(pref+'.json','w'),indent=1)
    print(json.dumps(res)[:1800])
