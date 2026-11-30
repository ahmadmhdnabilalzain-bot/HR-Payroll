import subprocess, numpy as np, cv2, sys
def frames(path,w,h,f0,f1):
    p=subprocess.run(['ffmpeg','-v','error','-i',path,'-vf',f'select=between(n\\,{f0}\\,{f1}),format=gray','-vsync','0','-f','rawvideo','-'],capture_output=True)
    return np.frombuffer(p.stdout,np.uint8).reshape(-1,h,w)
def track(a):
    ls=[0.0]; tx=[0.0]; ty=[0.0]
    for i in range(1,len(a)):
        p0=cv2.goodFeaturesToTrack(a[i-1],maxCorners=300,qualityLevel=0.01,minDistance=8)
        p1,st,_=cv2.calcOpticalFlowPyrLK(a[i-1],a[i],p0,None,winSize=(21,21),maxLevel=3)
        ok=st.ravel()==1
        M,inl=cv2.estimateAffinePartial2D(p0[ok],p1[ok],method=cv2.RANSAC,ransacReprojThreshold=0.5)
        s=np.hypot(M[0,0],M[1,0]); ls.append(ls[-1]+np.log(s)); tx.append(tx[-1]+M[0,2]); ty.append(ty[-1]+M[1,2])
    return np.array(ls),np.array(tx),np.array(ty)
def report(lab,a):
    ls,tx,ty=track(a)
    v=np.diff(ls); acc=np.diff(v)
    print(f'{lab}: mean log-scale per frame {v.mean():.5f}, std of its second difference {acc.std():.5f}, ratio jitter/velocity {acc.std()/(abs(v.mean())+1e-9):.2f}')
if __name__=='__main__':
    R='/tmp/claude-0/media/refs/'
    report('oracle robot hall push (reference, camera)',frames(R+'oracle.mp4',1280,720,5,44)[:,100:500,200:800])
    report('oracle datacentre push (reference)',frames(R+'oracle.mp4',1280,720,450,497)[:,100:500,200:800])
    kit=sys.argv[1]
    report('kit S1 push (frames 70-135)',frames(kit,1920,1080,70,135)[:,120:520,260:900])
    report('kit S6 push (frames 430-452)',frames(kit,1920,1080,430,452)[:,100:500,300:940])
