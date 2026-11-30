import numpy as np, json, cv2
S='/tmp/claude-0/media/v3/study/'
CF=json.load(open(S+'cuts_final.json'))
A2=json.load(open(S+'audio2.json')) if __import__('os').path.exists(S+'audio2.json') else {}
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
DUR={'oracle':55.0,'sap':69.49,'odoo':145.28}
NF={'oracle':1650,'sap':1666,'odoo':3632}
out={}
for film in FPS:
    rows=[r for r in CF[film] if r['scene_boundary']]
    f=FPS[film]
    ends=[r['t'] for r in rows]
    starts=[0.0]+[r['t']+r['active_frames']/f for r in rows]
    ends=ends+[DUR[film]]
    lens=np.array([e-s for s,e in zip(starts,ends)])
    bins=[0,0.5,1,1.5,2,3,4,6,10,20,200]
    h,_=np.histogram(lens,bins=bins)
    res=dict(n_shots=len(lens),mean=float(lens.mean()),median=float(np.median(lens)),min=float(lens.min()),max=float(lens.max()),cuts_per_min=len(rows)/DUR[film]*60,
        hist={f'{bins[i]}-{bins[i+1]}s':int(h[i]) for i in range(len(h))},
        longest=[(round(s,2),round(l,2)) for s,l in sorted(zip(starts,lens),key=lambda x:-x[1])[:6]],lens=[round(float(x),2) for x in lens])
    # shot length in beats
    if film in A2 and 'tempo_bpm' in A2[film]:
        bpm=A2[film]['tempo_bpm']; beat=60/bpm
        lb=lens/beat; res['tempo_bpm']=bpm; res['shot_len_beats_median']=float(np.median(lb))
        res['frac_shots_integer_beats_(+-0.15)']=float(np.mean(np.abs(lb-np.round(lb))<0.15))
        # null: uniform fractional
        res['null_frac_integer_beats']=0.30
    out[film]=res
    print(film,{k:v for k,v in res.items() if k!='lens'})
# colour: k-means palette per film from 1 frame/s, ignoring near-gray extremes; contrast = p95-p5 luma
for film in FPS:
    a=np.load(S+f'npy/{film}.npy')[:NF[film]]
    idx=np.linspace(0,NF[film]-1,min(160,NF[film])).astype(int)
    px=a[idx][:,::6,::6].reshape(-1,3).astype(np.float32)
    lab=cv2.cvtColor(px.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_RGB2LAB).reshape(-1,3).astype(np.float32)
    crit=(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,20,1.0)
    _,lbl,cen=cv2.kmeans(lab,6,None,crit,3,cv2.KMEANS_PP_CENTERS)
    cnt=np.bincount(lbl.ravel(),minlength=6)/len(lbl)
    rgb=cv2.cvtColor(cen.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_LAB2RGB).reshape(-1,3)
    order=np.argsort(-cnt)
    pal=[('#%02X%02X%02X'%tuple(int(v) for v in rgb[i]),round(float(cnt[i]),3)) for i in order]
    g=(0.299*px[:,0]+0.587*px[:,1]+0.114*px[:,2])
    # saturation mean
    hsv=cv2.cvtColor(px.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_RGB2HSV).reshape(-1,3)
    out[film]['palette']=pal; out[film]['luma_p5_p50_p95']=[float(np.percentile(g,5)),float(np.percentile(g,50)),float(np.percentile(g,95))]; out[film]['mean_sat']=float(hsv[:,1].mean()/255)
    # per-second mean luma series for rhythm (dark/light alternation)
    ml=[float(np.mean([cv2.cvtColor(a[min(NF[film]-1,int(s*FPS[film])+k)],cv2.COLOR_RGB2GRAY).mean() for k in (0,)])) for s in range(int(DUR[film]))]
    out[film]['luma_per_s']=[round(x) for x in ml]
    print(film,'palette',pal,'luma p5/50/95',out[film]['luma_p5_p50_p95'],'sat',round(out[film]['mean_sat'],2))
json.dump(out,open(S+'pacing.json','w'))
