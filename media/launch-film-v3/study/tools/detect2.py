import numpy as np, json, cv2
S='/tmp/claude-0/media/v3/study/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
D=json.load(open(S+'detect.json'))
out={}
for name in FPS:
    a=np.load(S+f'npy/{name}.npy')[:NF[name]]
    n=len(a)
    # structure signature: gradient magnitude at 160x90, normalised by its mean
    sig=[]
    for i in range(n):
        g=cv2.cvtColor(a[i],cv2.COLOR_RGB2GRAY)
        g=cv2.resize(g,(160,90),interpolation=cv2.INTER_AREA).astype(np.float32)
        gx=cv2.Sobel(g,cv2.CV_32F,1,0); gy=cv2.Sobel(g,cv2.CV_32F,0,1)
        m=np.sqrt(gx*gx+gy*gy); m=m/(m.mean()+1e-3)
        sig.append(m)
    s=np.zeros(n)
    for i in range(1,n): s[i]=np.abs(sig[i]-sig[i-1]).mean()
    # colour-hist chi distance (flash insensitive-ish via normalised chroma)
    cand=[]
    for i in range(2,n-2):
        lo=max(1,i-8);hi=min(n,i+9)
        nb=np.concatenate([s[lo:i],s[i+1:hi]])
        base=np.median(nb)+1e-3
        if s[i]>0.55 and s[i]/base>2.6 and s[i]>=s[i-1] and s[i]>=s[i+1]:
            cand.append(i)
    prev=sorted(set(D[name]['hard']+[x[0] for x in D[name]['soft']]))
    new=[c for c in cand if min(abs(c-p) for p in prev)>10]
    out[name]=dict(s=s.tolist(),cand=cand,new=new)
    f=FPS[name]
    print(name,'cands',len(cand),'new(not within 10f of earlier events)',len(new),[round(c/f,2) for c in new])
json.dump(out,open(S+'detect2.json','w'))
