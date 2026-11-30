"""Compare candidate easing presets with the measured series (RMSE after the best start/length alignment)."""
import numpy as np, cv2, json
S='/tmp/claude-0/media/v3/study/'
NF={'oracle':1650,'sap':1666,'odoo':3632}
A={}
def arr(n):
    if n not in A: A[n]=np.load(S+f'npy/{n}.npy')[:NF[n]]
    return A[n]
def gray(n,i): return cv2.cvtColor(arr(n)[i],cv2.COLOR_RGB2GRAY).astype(np.float32)
def bez(x1,y1,x2,y2):
    def f(t):
        t=np.asarray(t,float); lo=np.zeros_like(t); hi=np.ones_like(t)
        for _ in range(40):
            s=(lo+hi)/2; x=3*(1-s)**2*s*x1+3*(1-s)*s**2*x2+s**3; m=x<t; lo=np.where(m,s,lo); hi=np.where(m,hi,s)
        s=(lo+hi)/2; return 3*(1-s)**2*s*y1+3*(1-s)*s**2*y2+s**3
    return f
PRE={'linear':lambda t:np.asarray(t,float),'out(.16,1,.3,1)':bez(.16,1,.3,1),'outSoft(.22,1,.36,1)':bez(.22,1,.36,1),'outCubic(.33,1,.68,1)':bez(.33,1,.68,1),
 'outQuad(.25,.46,.45,.94)':bez(.25,.46,.45,.94),'(0,0,.2,1)':bez(0,0,.2,1),'(.4,0,.2,1)':bez(.4,0,.2,1),'inOut(.65,0,.35,1)':bez(.65,0,.35,1),'inOutSoft(.45,0,.55,1)':bez(.45,0,.55,1),
 'in(.55,0,.9,.45)':bez(.55,0,.9,.45),'whip(.3,.7,.1,1)':bez(.3,.7,.1,1),'(.1,.9,.3,1)':bez(.1,.9,.3,1)}
def rmse_for(series,name):
    s=np.asarray(series,float); s=(s-s[0])/(s[-1]-s[0]+1e-9)
    best=None
    # series[k] = state after frame k. progress at frame k = (k - k0 + 1)/N ; search k0 in 0..len//2 and N in range
    n=len(s); out={}
    for pn,pf in PRE.items():
        b=9
        for k0 in range(0,n-3):
            for N in range(3,n-k0+1):
                k=np.arange(n)
                t=np.clip((k-k0)/N,0,1)
                e=((pf(t)-s)**2).mean()**.5
                if e<b: b=e; arg=(k0,N)
        out[pn]=(round(float(b),3),arg)
    return out
series={}
# oracle curved-wipe edge (fraction of width) from frame 396
def edge_x(i):
    row=arr('oracle')[i][60:120].astype(float).mean(2).mean(0); idx=np.where(row>150)[0]; return idx[-1]/320 if len(idx) else 0
series['oracle curved wipe edge']=[edge_x(i) for i in range(397,412)]
# lens width
def lens_w(i):
    m=(gray('oracle',i)<35).astype(np.uint8); cs=np.where(m.sum(0)>2)[0]; return (cs[-1]-cs[0])/320 if len(cs)>3 else 0
series['oracle lens width']=[lens_w(i) for i in range(879,890)]
# dip luma 1490.. (mean luma)
series['oracle dip luma (inverted)']=[-gray('oracle',i).mean() for i in range(1500,1520)]
# phase correlation based translation for odoo slides
def trans(n,f0,f1,axis):
    g=[cv2.resize(gray(n,i),(160,90)) for i in range(f0,f1+1)]
    v=[0.0]
    for k in range(1,len(g)):
        (dx,dy),r=cv2.phaseCorrelate(g[k-1],g[k]); v.append(v[-1]+(dx if axis=='x' else dy))
    return v
series['odoo doc slide-up (B09)']=trans('odoo',456,482,'y')
series['odoo slide-in (B52)']=trans('odoo',3425,3441,'x')
series['odoo whip B40 (A half)']=trans('odoo',2918,2926,'x')
# underline width f190-199
def under_w(i):
    a=arr('oracle')[i].astype(int); m=(a[...,0]>170)&(a[...,1]>110)&(a[...,2]<90)&(a[...,0]-a[...,2]>100); cs=np.where(m.sum(0)>0)[0]; return (cs[-1]-cs[0]+1)/320 if len(cs)>1 else 0
series['oracle underline head (draw)']=[under_w(i) for i in range(189,200)]
res={}
for k,v in series.items():
    r=rmse_for(v,k); res[k]=r
    srt=sorted(r.items(),key=lambda x:x[1][0])
    print(k,'n',len(v),'series',[round(float(x),3) for x in v][:16])
    print('   best:',[(a,b[0]) for a,b in srt[:4]],'| linear',r['linear'][0],'| out',r['out(.16,1,.3,1)'][0],'| inOut',r['inOut(.65,0,.35,1)'][0],'| in',r['in(.55,0,.9,.45)'][0],'| whip',r['whip(.3,.7,.1,1)'][0])
json.dump(res,open(S+'ease_eval.json','w'))
