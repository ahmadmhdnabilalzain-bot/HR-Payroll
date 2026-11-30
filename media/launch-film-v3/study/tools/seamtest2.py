import subprocess, numpy as np, sys
mp4=sys.argv[1]
frames=[int(x) for x in sys.argv[2].split(',')]
bad=0
for n in frames:
    p=subprocess.run(['ffmpeg','-v','error','-i',mp4,'-vf',f'select=eq(n\\,{n})','-frames:v','1','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True)
    g=np.frombuffer(p.stdout,np.uint8).reshape(1080,1920).astype(float)
    # flat stage strip: top 60 rows and bottom 60 rows (nothing drawn there in most frames)
    res=[]
    for name,reg in (('top',g[:60]),('bottom',g[-60:])):
        dx=np.abs(np.diff(reg,axis=1)).mean(0)
        base=np.median(dx)+0.02
        outl=[int(i) for i in np.where(dx>base*6+0.5)[0]]
        # vertical step between row blocks: left/right halves mean luma difference at 64-multiples
        res.append((name,len(outl),outl[:6]))
    # tile-boundary column test across whole frame: mean abs diff at columns k*256-1 vs average of neighbours +-8
    d=np.abs(np.diff(g,axis=1)).mean(0)
    ratios=[d[k*256-1]/(np.mean(np.r_[d[k*256-9:k*256-2],d[k*256+1:k*256+8]])+1e-6) for k in range(1,7)]
    rows=np.abs(np.diff(g,axis=0)).mean(1)
    rr=[rows[k*256-1]/(np.mean(np.r_[rows[k*256-9:k*256-2],rows[k*256+1:k*256+8]])+1e-6) for k in range(1,4)]
    print(n,res,'col-boundary ratios',np.round(ratios,2).tolist(),'row-boundary ratios',np.round(rr,2).tolist())
