import numpy as np, json
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/media/v3/study/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
CF=json.load(open(S+'cuts_final.json'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',11)
TW,TH=136,77
for film in ['oracle','sap','odoo']:
    a=np.load(S+f'npy/{film}.npy')[:NF[film]]
    rows=[r for r in CF[film] if r['scene_boundary']]
    edges=[0]+[r['frame']+r['active_frames'] for r in rows]+[NF[film]-1]
    spans=[(edges[i],(rows[i]['frame']-1 if i<len(rows) else NF[film]-1)) for i in range(len(rows)+1)]
    # shot i spans from edges[i] to (next boundary frame -1)
    per_img=30
    for p in range(0,len(spans),per_img):
        chunk=spans[p:p+per_img]
        per_row=4
        nrows=(len(chunk)+per_row-1)//per_row
        img=Image.new('RGB',(per_row*(3*TW+10),nrows*(TH+14)),(30,30,30)); d=ImageDraw.Draw(img)
        for k,(s,e) in enumerate(chunk):
            e=max(s,e); mid=(s+e)//2
            x0=(k%per_row)*(3*TW+10); y0=(k//per_row)*(TH+14)
            d.text((x0+2,y0),f'#{p+k} f{s}-{e} ({s/FPS[film]:.2f}-{e/FPS[film]:.2f}s)',fill=(255,220,120),font=font)
            for j,f in enumerate([min(s+1,e),mid,max(e-1,s)]):
                t=Image.fromarray(a[min(f,len(a)-1)]).resize((TW,TH),Image.BILINEAR)
                img.paste(t,(x0+j*TW,y0+14))
        img.save(S+f'strips/shotcheck_{film}_{p//per_img}.jpg',quality=80)
    print(film,len(spans),'shots')
