import numpy as np, json
S='/tmp/claude-0/media/v3/study/'
a=np.load(S+'npy/oracle.npy')[:1650].astype(np.int16)
fps=30
# brand-field text: white-ish text on dark green. mask = bright pixels (min channel>140) in central band y 55..125
def area(i,thr=130):
    f=a[i][50:130]
    m=(f.min(2)>thr)
    return int(m.sum()), (np.where(m.sum(0)>0)[0][[0,-1]].tolist() if m.sum()>0 else [0,0])
out={}
segs={'s1_right_now':(160,215),'s2_logo_does':(505,600),'s3_more_than':(570,660),'s4_its_an':(615,700),'s5_that_simplifies':(680,720),'s6_with_oracle':(1050,1190),'s7_and_businesses':(1170,1230),'s8_to_unlock':(320,350),'s9_where':(440,520)}
for k,(f0,f1) in segs.items():
    ar=[area(i) for i in range(f0,f1)]
    out[k]=dict(f0=f0,area=[x[0] for x in ar],ext=[x[1] for x in ar])
    d=np.diff([x[0] for x in ar])
    # onsets: frames where area increases by > 12% of eventual max in a 3f window
    mx=max(x[0] for x in ar)+1
    ons=[]
    c=np.array([x[0] for x in ar],float)
    for i in range(3,len(c)):
        if c[i]-c[i-3]>0.10*mx and (not ons or i-ons[-1]>4): ons.append(i)
    print(k,'f0',f0,'max',mx,'onset frames(rel)',ons,'abs t',[round((f0+o)/fps,2) for o in ons])
json.dump(out,open(S+'textreveal.json','w'))
