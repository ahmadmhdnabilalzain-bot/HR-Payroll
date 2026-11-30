"""Full-resolution flicker checks on the final reel (streams frames, no big arrays).
1. corner patches (4 x 200x200): mean luma per frame, steps >= 2 levels between consecutive frames
2. temporal second difference on crops of the camera-push scenes (S1 frames 70-135, S6 frames 428-452) at full resolution
"""
import subprocess, numpy as np, sys, json
mp4=sys.argv[1]
W,H=1920,1080
p=subprocess.Popen(['ffmpeg','-v','error','-i',mp4,'-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
corners={'tl':(slice(0,200),slice(0,200)),'tr':(slice(0,200),slice(W-200,W)),'bl':(slice(H-200,H),slice(0,200)),'br':(slice(H-200,H),slice(W-200,W))}
crops={'S1 push crop':(range(70,136),(slice(120,520),slice(260,900))),'S6 push crop':(range(428,453),(slice(100,500),slice(300,940)))}
cm=[];prev=None;pp=None;frames=0
d1={k:[] for k in crops};d2={k:[] for k in crops};buf={k:[] for k in crops}
n=0
while True:
    raw=p.stdout.read(W*H)
    if len(raw)<W*H: break
    g=np.frombuffer(raw,np.uint8).reshape(H,W)
    cm.append([float(g[s].mean()) for s in corners.values()])
    for k,(rng,sl) in crops.items():
        if n in rng:
            buf[k].append(g[sl].astype(np.float32))
    n+=1
cm=np.array(cm)
steps=np.abs(np.diff(cm,axis=0))
flag=[(int(i+1),[round(float(x),1) for x in steps[i]]) for i in range(len(steps)) if steps[i].max()>=2.0]
print('frames',n,'corner steps >=2 levels:',len(flag))
print(flag)
out={'n':n,'corner_flags':flag}
for k,b in buf.items():
    b=np.array(b); D1=np.abs(np.diff(b,axis=0)).mean((1,2)); D2=np.abs(b[2:]-2*b[1:-1]+b[:-2]).mean((1,2))
    out[k]=dict(mean_D1=float(D1.mean()),mean_D2=float(D2.mean()),ratio=float(D2.mean()/(D1.mean()+1e-9)),max_ratio=float((D2/(D1[1:]+1e-3)).max()))
    print(k,out[k])
json.dump(out,open(mp4.rsplit('.',1)[0]+'_flicker2.json','w'),default=float)
