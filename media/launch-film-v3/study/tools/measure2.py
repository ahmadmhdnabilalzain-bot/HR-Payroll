import numpy as np, cv2, json
from scipy.optimize import minimize
S='/tmp/claude-0/media/v3/study/'
FPS={'oracle':30,'sap':24000/1001,'odoo':25}
NF={'oracle':1650,'sap':1666,'odoo':3632}
CF=json.load(open(S+'cuts_final.json'))
G={}
def gr(n):
    if n not in G:
        a=np.load(S+f'npy/{n}.npy')[:NF[n]]
        G[n]=np.array([cv2.cvtColor(cv2.resize(x,(160,90),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2GRAY) for x in a]).astype(np.float32)
    return G[n]
def RGB(n): return np.load(S+f'npy/{n}.npy')[:NF[n]]

# ---------- cubic bezier fit ----------
def bez_y(p,t):
    x1,y1,x2,y2=p
    lo=np.zeros_like(t);hi=np.ones_like(t)
    for _ in range(30):
        s=(lo+hi)/2; x=3*(1-s)**2*s*x1+3*(1-s)*s**2*x2+s**3
        m=x<t; lo=np.where(m,s,lo); hi=np.where(m,hi,s)
    s=(lo+hi)/2
    return 3*(1-s)**2*s*y1+3*(1-s)*s**2*y2+s**3
def fit(p):
    p=np.asarray(p,float); p=(p-p[0])/(p[-1]-p[0]+1e-9)
    # crop to active
    idx=np.where((p>0.015)&(p<0.985))[0]
    if len(idx)<3: return None
    a=max(0,idx[0]-1); b=min(len(p)-1,idx[-1]+1)
    q=p[a:b+1]; q=(q-q[0])/(q[-1]-q[0]+1e-9); t=np.linspace(0,1,len(q))
    best=None
    for x1 in (0.1,0.3,0.5,0.8):
        for y1 in (0.0,0.4,0.9):
            for x2 in (0.2,0.5,0.8):
                for y2 in (0.6,1.0):
                    f=lambda z:((bez_y([np.clip(z[0],0,1),np.clip(z[1],-0.5,1.6),np.clip(z[2],0,1),np.clip(z[3],-0.5,1.6)],t)-q)**2).sum()
                    r=minimize(f,[x1,y1,x2,y2],method='Nelder-Mead',options=dict(xatol=1e-3,fatol=1e-6,maxiter=300))
                    if best is None or r.fun<best[0]: best=(r.fun,r.x)
    z=best[1]; z=[float(np.clip(z[0],0,1)),float(np.clip(z[1],-.5,1.6)),float(np.clip(z[2],0,1)),float(np.clip(z[3],-.5,1.6))]
    return dict(bezier=[round(v,2) for v in z],rmse=round(float((best[0]/len(q))**.5),3),active_frames=int(b-a),start_idx=int(a),end_idx=int(b))

# ---------- trackers ----------
def trans(n,f0,f1):
    g=gr(n); dx=[0.0];dy=[0.0]
    for i in range(f0+1,f1+1):
        (a,b),r=cv2.phaseCorrelate(g[i-1],g[i]); dx.append(dx[-1]+a); dy.append(dy[-1]+b)
    return np.array(dx),np.array(dy)
def logscale(n,f0,f1,smin=0.9,smax=1.12,k=41):
    g=gr(n); H,W=g.shape[1:]; cx,cy=W/2,H/2; out=[0.0]
    for i in range(f0+1,f1+1):
        a=g[i-1];b=g[i];best=(9e9,1.0)
        for s in np.exp(np.linspace(np.log(smin),np.log(smax),k)):
            M=np.array([[s,0,cx-s*cx],[0,s,cy-s*cy]],np.float32)
            w=cv2.warpAffine(a,M,(W,H),borderMode=cv2.BORDER_REPLICATE)
            e=np.abs(w[10:-10,20:-20]-b[10:-10,20:-20]).mean()
            if e<best[0]: best=(e,s)
        out.append(out[-1]+np.log(best[1]))
    return np.array(out)

R={}
# ---------- 1. camera motion per shot (>=1.0 s), push rate %/s and drift %width/s ----------
cam=[]
for film in ['oracle','sap','odoo']:
    f=FPS[film]; rows=[r for r in CF[film] if r['scene_boundary']]
    edges=[0.0]+[r['t']+r['active_frames']/f for r in rows]+[DUR if False else NF[film]/f]
    for a,b in zip(edges[:-1],edges[1:]):
        if b-a<1.0: continue
        i0=int(round((a+0.15)*f)); i1=int(round((b-0.1)*f))
        if i1-i0<8: continue
        ls=logscale(film,i0,i1,0.97,1.03,25); dx,dy=trans(film,i0,i1)
        t=np.arange(len(ls))/f
        k=np.polyfit(t,ls,1)[0]*100  # % per s (log approx)
        kx=np.polyfit(t,dx/160,1)[0]*100; ky=np.polyfit(t,dy/90,1)[0]*100
        # linearity: r2 of scale fit
        cam.append(dict(film=film,t0=round(a,2),t1=round(b,2),dur=round(b-a,2),push_pct_per_s=round(float(k),2),drift_x_pctw_per_s=round(float(kx),2),drift_y_pcth_per_s=round(float(ky),2)))
    print(film,'camera rows',len([c for c in cam if c['film']==film]),flush=True)
R['camera']=cam

# ---------- 2. transition easing fits ----------
fits={}
def add(name,series,fps,note=''):
    r=fit(series)
    if r: r['ms']=round(r['active_frames']/fps*1000); r['note']=note
    fits[name]=r; print(name,r,flush=True)
# oracle wipe edge
g=gr('oracle');
def edge_x(i):
    row=RGB('oracle')[i][60:120].astype(float).mean(2).mean(0)
    idx=np.where(row>150)[0]; return idx[-1]/320 if len(idx) else 0
add('oracle_curved_wipe_edge',[edge_x(i) for i in range(396,416)],30,'x of leading edge, mid band (0..1 of width)')
# oracle lens width
def lens_w(i):
    m=(g[i]<35).astype(np.uint8); cs=np.where(m.sum(0)>2)[0]
    return (cs[-1]-cs[0])/160 if len(cs)>3 else 0
lw=[lens_w(i) for i in range(877,890)]; print('lens',lw)
add('oracle_lens_scale_through',lw[1:],30,'dark lens width / frame width (clipped at 1.0)')
# odoo slide B52, doc slide B09, whips
for nm,(a,b,ax) in {'odoo_slide_in_B52':(3422,3440,'dx'),'odoo_doc_slide_up_B09':(456,482,'dy'),'odoo_whip_B07':(350,366,'dx'),'odoo_whip_B40':(2916,2932,'dx'),'odoo_whip_B16':(1012,1026,'dx')}.items():
    dx,dy=trans('odoo',a,b); add(nm,dx if ax=='dx' else dy,25,'phase-correlation global translation')
# zooms (log scale)
for nm,(a,b) in {'odoo_push_B02':(138,154),'odoo_zoom_B04':(198,214),'odoo_zoom_B05':(262,278)}.items():
    ls=logscale('odoo',a,b,0.85,1.3,61); add(nm,ls,25,f'total scale x{np.exp(ls[-1]):.2f}')
# SAP lower third bar width (navy bar) B06 f215..240
def bar_w(film,i,y0,y1):
    a=RGB(film)[i][y0:y1].astype(int); m=(a[...,2]>40)&(a[...,2]<140)&(a[...,0]<35)&(a[...,1]<45)
    cs=np.where(m.sum(0)>2)[0]; return (cs[-1]-cs[0])/320 if len(cs)>3 else 0
bw=[bar_w('sap',i,120,150) for i in range(222,242)]; print('bar',[round(x,2) for x in bw])
add('sap_lower_third_bar',bw,24000/1001,'navy bar width/frame width')
# sap 'hire' letter slide: leftmost white col
def white_left(i):
    a=RGB('sap')[i]; m=(a.min(2)>220); cs=np.where(m[60:120].sum(0)>3)[0]; return cs[0]/320 if len(cs) else 1.0
wl=[white_left(i) for i in range(20,40)]; print('hire left',[round(x,2) for x in wl])
# oracle underline draw (amber)
def under_w(i):
    a=RGB('oracle')[i].astype(int); m=(a[...,0]>170)&(a[...,1]>110)&(a[...,2]<90)&(a[...,0]-a[...,2]>100)
    cs=np.where(m.sum(0)>0)[0]; return (cs[-1]-cs[0]+1)/320 if len(cs)>1 else 0
uw=[under_w(i) for i in range(184,200)]; print('under right now',[round(x,3) for x in uw])
add('oracle_underline_draw_right_now',uw,30,'amber underline width/frame width')
# oracle text reveal "To unlock the potential" right extent f322..f334
def text_right(i,y0=60,y1=120,thr=120):
    a=RGB('oracle')[i][y0:y1].astype(int); m=(a.mean(2)>thr)
    cs=np.where(m.sum(0)>0)[0]; return cs[-1]/320 if len(cs) else 0
tr=[text_right(i) for i in range(321,336)]; print('text right extent',[round(x,2) for x in tr])
R['fits']=fits; R['extra']=dict(lens=lw,bar=[float(x) for x in bw],hire_left=[float(x) for x in wl],under=[float(x) for x in uw],text_right=[float(x) for x in tr])
json.dump(R,open(S+'measure2.json','w'),default=lambda o: o.item() if hasattr(o,'item') else str(o))
print('done')
