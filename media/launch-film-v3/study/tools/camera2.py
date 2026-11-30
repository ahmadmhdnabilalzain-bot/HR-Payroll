import numpy as np, cv2, json
S='/tmp/claude-0/media/v3/study/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
CF=json.load(open(S+'cuts_final.json'))
out=[]
for film in FPS:
    f=FPS[film]
    a=np.load(S+f'npy/{film}.npy')[:NF[film]]
    G=[cv2.cvtColor(x,cv2.COLOR_RGB2GRAY) for x in a]
    # shot boundaries: all rows (incl in-shot events that change the picture are not boundaries) -> only scene boundaries
    rows=[r for r in CF[film] if r['scene_boundary']]
    marks=[0]+[r['frame']+r['active_frames']+2 for r in rows]
    ends=[r['frame']-1 for r in rows]+[NF[film]-1]
    for s,e in zip(marks,ends):
        if e-s<f*1.0: continue
        s+=int(0.1*f); e-=int(0.1*f)
        step=max(2,int(round(0.1*f)))
        logs=[0.0]; tx=[0.0]; ty=[0.0]; inl=[]; t=[0.0]
        i=s
        while i+step<=e:
            p0=cv2.goodFeaturesToTrack(G[i],maxCorners=150,qualityLevel=0.01,minDistance=6)
            if p0 is None or len(p0)<12: i+=step; continue
            p1,st,err=cv2.calcOpticalFlowPyrLK(G[i],G[i+step],p0,None,winSize=(15,15),maxLevel=3)
            ok=st.ravel()==1
            if ok.sum()<10: i+=step; continue
            M,inliers=cv2.estimateAffinePartial2D(p0[ok],p1[ok],method=cv2.RANSAC,ransacReprojThreshold=1.0)
            if M is None: i+=step; continue
            sc=np.hypot(M[0,0],M[1,0])
            # translation about frame centre
            c=np.array([160,90.0]); c2=M[:, :2]@c+M[:,2]; d=c2-c
            logs.append(logs[-1]+np.log(sc)); tx.append(tx[-1]+d[0]); ty.append(ty[-1]+d[1]); inl.append(float(inliers.mean())); t.append(t[-1]+step/f)
            i+=step
        if len(t)<5: continue
        t=np.array(t)
        k=np.polyfit(t,logs,1)[0]; kx=np.polyfit(t,tx,1)[0]; ky=np.polyfit(t,ty,1)[0]
        resid=np.std(np.array(logs)-np.polyval(np.polyfit(t,logs,1),t))
        out.append(dict(film=film,t0=round(s/f,2),t1=round(e/f,2),push_pct_per_s=round((np.exp(k)-1)*100,2),drift_x_pct_w_per_s=round(kx/320*100,2),drift_y_pct_h_per_s=round(ky/180*100,2),inlier=round(float(np.mean(inl)),2),resid_logscale=round(float(resid),4)))
json.dump(out,open(S+'camera2.json','w'))
for film in FPS:
    r=[x for x in out if x['film']==film and x['inlier']>=0.6]
    p=np.array([x['push_pct_per_s'] for x in r])
    print(film,'n shots',len(r),'push %/s median',np.median(p),'p10/p90',np.percentile(p,10),np.percentile(p,90),'share >+1%/s',float(np.mean(p>1)),'share <-1%/s',float(np.mean(p<-1)))
    big=sorted(r,key=lambda x:-abs(x['push_pct_per_s']))[:6]
    for b in big: print('   ',b)
