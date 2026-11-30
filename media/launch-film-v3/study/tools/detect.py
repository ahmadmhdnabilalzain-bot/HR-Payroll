import numpy as np, json
S='/tmp/claude-0/media/v3/study/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
out={}
for name in FPS:
    a=np.load(S+f'npy/{name}.npy')[:NF[name]].astype(np.float32)
    g=(0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2])
    n=len(g)
    d1=np.zeros(n)
    d1[1:]=np.abs(g[1:]-g[:-1]).mean((1,2))
    def hist(f):
        h,_=np.histogram(f,bins=32,range=(0,255)); return h/h.sum()
    H=np.array([hist(x) for x in g])
    hd=np.zeros(n); hd[1:]=0.5*np.abs(H[1:]-H[:-1]).sum(1)
    d6=np.zeros(n)
    for i in range(6,n-6): d6[i]=np.abs(g[i+6]-g[i-6]).mean()
    med=np.zeros(n)
    for i in range(n):
        lo=max(0,i-15);hi=min(n,i+16); med[i]=np.median(d1[lo:hi])
    hard=[i for i in range(1,n) if d1[i]>max(10,4*max(med[i],1.0)) or hd[i]>0.45]
    hm=[]
    for i in hard:
        if hm and i-hm[-1]<=2:
            if d1[i]>d1[hm[-1]]: hm[-1]=i
        else: hm.append(i)
    soft=[]
    for i in range(12,n-12):
        if d6[i]>14 and d6[i]==d6[i-8:i+9].max():
            if any(abs(i-h)<=8 for h in hm): continue
            pre=np.abs(g[i-6]-g[i-12]).mean(); post=np.abs(g[i+12]-g[i+6]).mean()
            soft.append((i,float(d6[i]),float(pre),float(post)))
    out[name]=dict(fps=FPS[name],n=n,hard=[int(h) for h in hm],soft=soft,d1=d1.tolist(),hd=hd.tolist(),d6=d6.tolist())
    print(name,n,'hard',len(hm),'soft',len(soft))
json.dump(out,open(S+'detect.json','w'))
