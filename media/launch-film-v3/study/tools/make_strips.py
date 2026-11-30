import numpy as np, json, cv2, sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/media/v3/study/'
D=json.load(open(S+'detect.json'))
NF={'oracle':1650,'sap':1666,'odoo':3632}
font=ImageFont.load_default()
try:
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
except Exception: pass
TW,TH=224,126; COLS=7
out={}
for name,v in D.items():
    fps=v['fps']
    a=np.load(S+f'npy/{name}.npy')[:NF[name]]
    ev=sorted(set(v['hard']+[s[0] for s in v['soft']]))
    # cluster events closer than 14 frames
    cl=[]
    for e in ev:
        if cl and e-cl[-1][-1]<=14: cl[-1].append(e)
        else: cl.append([e])
    items=[]
    for ci,c in enumerate(cl):
        lo=max(0,c[0]-10); hi=min(len(a)-1,c[-1]+10)
        idx=list(range(lo,hi+1))
        if len(idx)>21:
            # keep dense on first event (-10..+10) if cluster long, else stride
            if c[-1]-c[0]<=10: idx=idx[:21]
            else: idx=[int(round(x)) for x in np.linspace(lo,hi,21)]
        # per-frame phase-correlation shift + d1
        g=[cv2.cvtColor(a[i],cv2.COLOR_RGB2GRAY).astype(np.float32) for i in range(max(0,lo-1),hi+1)]
        info=[]
        for k in range(1,len(g)):
            (dx,dy),resp=cv2.phaseCorrelate(g[k-1],g[k])
            info.append((max(0,lo-1)+k,round(float(dx),1),round(float(dy),1),round(float(resp),2),round(float(v['d1'][max(0,lo-1)+k]),1)))
        items.append(dict(ci=ci,events=c,idx=idx,info=info))
    out[name]=items
    # render images, 3 boundaries per image
    per=3
    for pi in range(0,len(items),per):
        rows=[]
        for it in items[pi:pi+per]:
            n=len(it['idx']); r=(n+COLS-1)//COLS
            hdr=24
            img=Image.new('RGB',(COLS*TW,hdr+r*TH),(20,20,20))
            dr=ImageDraw.Draw(img)
            dr.text((4,4),f"{name} B{it['ci']:02d} events@{[round(e/fps,2) for e in it['events']]}s frames {it['events']}",fill=(255,220,120),font=font)
            for k,i in enumerate(it['idx']):
                t=Image.fromarray(a[i]).resize((TW,TH),Image.BILINEAR)
                x=(k%COLS)*TW; y=hdr+(k//COLS)*TH
                img.paste(t,(x,y))
                ev0=it['events'][0]
                lab=f"{i-ev0:+d}" + ("*" if i in it['events'] else "")
                dr.rectangle([x,y,x+38,y+15],fill=(0,0,0)); dr.text((x+2,y+1),lab,fill=(0,255,0) if i in it['events'] else (255,255,255),font=font)
            rows.append(img)
        H=sum(im.height for im in rows)
        sheet=Image.new('RGB',(COLS*TW,H),(0,0,0)); y=0
        for im in rows: sheet.paste(im,(0,y)); y+=im.height
        sheet.save(S+f'strips/{name}_{pi//per:02d}.jpg',quality=82)
    print(name,len(items),'boundaries',(len(items)+per-1)//per,'images')
json.dump(out,open(S+'boundaries.json','w'))
