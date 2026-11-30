import subprocess, numpy as np, cv2, json
R='/tmp/claude-0/media/refs/'
def grab(film,t):
    p='/tmp/claude-0/media/v3/study/frames/_m.png'
    subprocess.run(['ffmpeg','-y','-v','error','-ss',str(t),'-i',R+film+'.mp4','-frames:v','1',p],check=True)
    return cv2.imread(p)
res=[]
def measure(film,t,thr=200,inv=False,label=''):
    im=grab(film,t); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    H,W=g.shape
    m=(g<thr) if inv else (g>thr)
    m=m.astype(np.uint8)
    # drop big blobs
    n,lbl,stats,_=cv2.connectedComponentsWithStats(m,8)
    keep=np.zeros_like(m)
    heights=[]
    for i in range(1,n):
        x,y,w,h,a=stats[i]
        if a<12 or h>0.2*H or w>0.5*W: continue
        keep[lbl==i]=1; heights.append((x,y,w,h))
    ys=np.where(keep.sum(1)>0)[0]; xs=np.where(keep.sum(0)>0)[0]
    if len(ys)==0: print(film,t,'none'); return
    hs=np.array([h for x,y,w,h in heights])
    # line grouping by y centre
    cy=np.array([y+h/2 for x,y,w,h in heights])
    order=np.argsort(cy); lines=[]; cur=[order[0]]
    for i in order[1:]:
        if cy[i]-cy[cur[-1]]>0.04*H: lines.append(cur); cur=[i]
        else: cur.append(i)
    lines.append(cur)
    info=[]
    for ln in lines:
        top=min(heights[i][1] for i in ln); bot=max(heights[i][1]+heights[i][3] for i in ln)
        xl=min(heights[i][0] for i in ln); xr=max(heights[i][0]+heights[i][2] for i in ln)
        # tallest glyph (ascender) approximates cap/ascender height
        tall=max(heights[i][3] for i in ln)
        info.append(dict(top_pct=round(top/H*100,1),bot_pct=round(bot/H*100,1),left_pct=round(xl/W*100,1),right_pct=round(xr/W*100,1),tallest_glyph_pct=round(tall/H*100,1),n_glyphs=len(ln)))
    res.append(dict(film=film,t=t,label=label,lines=info))
    print(film,t,label,info)
for t,l in [(6.5,'right now? (bold payoff)'),(17.6,'ORACLE AI Database'),(19.9,'It\'s more than a database...'),(21.9,"It's an AI-optimized"),(37.5,'developers can'),(39.6,'and businesses can deliver more value.'),(18.9,'does just that.')]:
    measure('oracle',t,200,False,l)
measure('sap',11.5,60,True,'lower third name (dark text?)')
json.dump(res,open('/tmp/claude-0/media/v3/study/typemetrics.json','w'))
