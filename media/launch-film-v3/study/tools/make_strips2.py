import numpy as np, json
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/media/v3/study/'
D2=json.load(open(S+'detect2.json'))
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
TW,TH,COLS=224,126,7
items=[]
for name in ['oracle','sap','odoo']:
    for c in D2[name]['new']: items.append((name,c))
for pi in range(0,len(items),3):
    rows=[]
    for name,c in items[pi:pi+3]:
        a=np.load(S+f'npy/{name}.npy')[:NF[name]]
        idx=list(range(max(0,c-10),min(len(a),c+11)))
        r=(len(idx)+COLS-1)//COLS
        img=Image.new('RGB',(COLS*TW,24+r*TH),(20,20,20)); dr=ImageDraw.Draw(img)
        dr.text((4,4),f"NEW {name} cand frame {c} t={c/FPS[name]:.2f}s",fill=(255,160,160),font=font)
        for k,i in enumerate(idx):
            t=Image.fromarray(a[i]).resize((TW,TH),Image.BILINEAR)
            x=(k%COLS)*TW;y=24+(k//COLS)*TH
            img.paste(t,(x,y)); dr.rectangle([x,y,x+38,y+15],fill=(0,0,0)); dr.text((x+2,y+1),f"{i-c:+d}",fill=(0,255,0) if i==c else (255,255,255),font=font)
        rows.append(img)
    H=sum(i.height for i in rows); sh=Image.new('RGB',(COLS*TW,H)); y=0
    for im in rows: sh.paste(im,(0,y)); y+=im.height
    sh.save(S+f'strips/new_{pi//3:02d}.jpg',quality=82)
print(len(items))
