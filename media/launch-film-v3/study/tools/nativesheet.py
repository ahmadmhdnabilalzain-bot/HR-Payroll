import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/media/v3/study/'
film,out,f0,f1=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
cols=int(sys.argv[5]) if len(sys.argv)>5 else 8
step=int(sys.argv[6]) if len(sys.argv)>6 else 1
tw=int(sys.argv[7]) if len(sys.argv)>7 else 196
th=int(tw*9/16)
a=np.load(S+f'npy/{film}.npy')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12)
idx=list(range(f0,f1+1,step)); rows=(len(idx)+cols-1)//cols
sh=Image.new('RGB',(cols*tw,rows*th)); d=ImageDraw.Draw(sh)
for k,i in enumerate(idx):
    t=Image.fromarray(a[i]).resize((tw,th),Image.BILINEAR); x=(k%cols)*tw; y=(k//cols)*th
    sh.paste(t,(x,y)); d.rectangle([x,y,x+34,y+13],fill=(0,0,0)); d.text((x+1,y),str(i),fill=(0,255,0),font=font)
sh.save(out,quality=82)
