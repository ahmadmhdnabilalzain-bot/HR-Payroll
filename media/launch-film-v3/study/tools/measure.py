import numpy as np, cv2, json, itertools, sys
S='/tmp/claude-0/media/v3/study/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
A={}
def load(n):
    if n not in A: A[n]=np.load(S+f'npy/{n}.npy')[:NF[n]]
    return A[n]
def gray(n,i): return cv2.cvtColor(load(n)[i],cv2.COLOR_RGB2GRAY).astype(np.float32)

def bez(x1,y1,x2,y2,t):
    # solve x(s)=t by bisection
    lo=np.zeros_like(t); hi=np.ones_like(t)
    for _ in range(40):
        s=(lo+hi)/2
        x=3*(1-s)**2*s*x1+3*(1-s)*s**2*x2+s**3
        m=x<t
        lo=np.where(m,s,lo); hi=np.where(m,hi,s)
    s=(lo+hi)/2
    return 3*(1-s)**2*s*y1+3*(1-s)*s**2*y2+s**3

def fit_bezier(t,p):
    """t,p in [0,1] arrays; grid search cubic-bezier (x1,y1,x2,y2)."""
    t=np.asarray(t,float); p=np.asarray(p,float)
    best=(9e9,None)
    xs=np.linspace(0,1,11); ys=np.linspace(-0.4,1.4,19)
    for x1 in xs:
        for x2 in xs:
            for y1 in ys:
                for y2 in ys:
                    e=((bez(x1,y1,x2,y2,t)-p)**2).sum()
                    if e<best[0]: best=(e,(round(x1,2),round(y1,2),round(x2,2),round(y2,2)))
    rmse=(best[0]/len(t))**.5
    return best[1],round(float(rmse),3)

def norm_series(v):
    v=np.asarray(v,float); v=v-v[0]
    if abs(v[-1])<1e-9: return v
    return v/v[-1]

def active_range(p,lo=0.02,hi=0.98):
    p=np.asarray(p); idx=np.where((p>lo)&(p<hi))[0]
    return (int(idx[0]),int(idx[-1])) if len(idx) else None

def trans_series(n,f0,f1):
    """cumulative translation from phase correlation between consecutive frames"""
    dx=[0.0];dy=[0.0];resp=[0.0]
    for i in range(f0+1,f1+1):
        (a,b),r=cv2.phaseCorrelate(gray(n,i-1),gray(n,i))
        dx.append(dx[-1]+a); dy.append(dy[-1]+b); resp.append(r)
    return np.array(dx),np.array(dy),np.array(resp)

def scale_series(n,f0,f1,smin=0.7,smax=1.4):
    """per-frame scale (about center) of frame i relative to i-1 by brute-force; returns cumulative log scale"""
    H,W=180,320; cx,cy=W/2,H/2
    out=[0.0]
    for i in range(f0+1,f1+1):
        a=gray(n,i-1); b=gray(n,i); best=(9e9,1.0)
        for s in np.exp(np.linspace(np.log(smin),np.log(smax),61)):
            M=np.array([[s,0,cx-s*cx],[0,s,cy-s*cy]],np.float32)
            w=cv2.warpAffine(a,M,(W,H),borderMode=cv2.BORDER_REPLICATE)
            e=np.abs(w[20:-20,40:-40]-b[20:-20,40:-40]).mean()
            if e<best[0]: best=(e,s)
        out.append(out[-1]+np.log(best[1]))
    return np.array(out)

def luma(n,f0,f1): return np.array([gray(n,i).mean() for i in range(f0,f1+1)])
def d1(n,f0,f1): return np.array([np.abs(gray(n,i)-gray(n,i-1)).mean() for i in range(f0,f1+1)])

R={}
def rec(name,film,f0,f1,kind,series,note=''):
    fps=FPS[film]
    p=norm_series(series) if kind!='flash' else None
    d=dict(film=film,f0=f0,f1=f1,t0=round(f0/fps,3),kind=kind,note=note,raw=[round(float(x),3) for x in series])
    if p is not None and abs(series[-1]-series[0])>1e-6:
        ar=active_range(p)
        if ar:
            a,b=ar; a=max(0,a-1); b=min(len(p)-1,b+1)
            tt=np.linspace(0,1,b-a+1); pp=(p[a:b+1]-p[a])/(p[b]-p[a]+1e-9)
            bz,rm=fit_bezier(tt,pp)
            d.update(active_frames=b-a,active_ms=round((b-a)/fps*1000),start=f0+a,end=f0+b,bezier=bz,rmse=rm,p=[round(float(x),3) for x in p])
    R[name]=d
    print(name,{k:v for k,v in d.items() if k in('kind','active_frames','active_ms','bezier','rmse','start','end')})

# --- Odoo whips: horizontal translation
for nm,(a,b) in {'odoo_whip_B07':(352,364),'odoo_whip_B40':(2918,2934),'odoo_whip_B49':(3350,3362),'odoo_slide_B52':(3424,3438),'odoo_docup_B09':(458,480)}.items():
    dx,dy,r=trans_series('odoo',a,b)
    rec(nm,'odoo',a,b,'translate',dx if abs(dx[-1])>abs(dy[-1]) else dy,note=f'dx_total={dx[-1]:.1f}px dy_total={dy[-1]:.1f}px (320x180 scale)')
# --- Odoo zooms
for nm,(a,b) in {'odoo_zoom_B04':(198,214),'odoo_zoom_B05':(262,276),'odoo_zoom_B45':(3156,3170),'odoo_zoom_B03':(170,182)}.items():
    s=scale_series('odoo',a,b)
    rec(nm,'odoo',a,b,'logscale',s,note=f'total scale x{np.exp(s[-1]):.2f}')
# --- Oracle lens scale-through: bbox of dark disc
def lens_diam(i):
    g=gray('oracle',i); m=(g<35).astype(np.uint8)
    H,W=m.shape; sub=m[:, :]
    cs=np.where(m.sum(0)>5)[0]
    return (cs[-1]-cs[0]) if len(cs)>3 else 0
ld=[lens_diam(i) for i in range(878,889)]
print('oracle lens width px',ld)
R['oracle_lens']=dict(widths=ld,f0=878)
# --- Oracle curved wipe edge x
def edge_x(i):
    g=gray('oracle',i)[60:120,:]  # middle band
    colm=g.mean(0)
    idx=np.where(colm>150)[0]
    return idx[-1] if len(idx) else 0
ex=[edge_x(i) for i in range(396,416)]
print('oracle wipe edge x',ex)
R['oracle_wipe_edge']=dict(x=[int(v) for v in ex],f0=396)
exa=np.array(ex,float)
rec('oracle_wipe','oracle',396,415,'edge',exa-exa[0])
# --- Flash luma curves
for nm,(film,a,b) in {'sap_flash_B05':('sap',172,190),'sap_flash_B21':('sap',660,678),'sap_flash_B33':('sap',936,950),'sap_flash_B52':('sap',1498,1512),'oracle_dip_B36':('oracle',1490,1515),'odoo_dim_B41':('odoo',3000,3010)}.items():
    l=luma(film,a,b)
    R[nm]=dict(film=film,f0=a,luma=[round(float(x),1) for x in l],kind='luma')
    print(nm,[round(float(x)) for x in l])
json.dump(R,open(S+'measure.json','w'))
