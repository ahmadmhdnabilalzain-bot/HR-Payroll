import subprocess, numpy as np, sys
def frames(path,w,h,f0,f1):
    p=subprocess.run(['ffmpeg','-v','error','-i',path,'-vf',f'select=between(n\\,{f0}\\,{f1}),format=gray','-vsync','0','-f','rawvideo','-'],capture_output=True)
    return np.frombuffer(p.stdout,np.uint8).reshape(-1,h,w).astype(np.float32)
def ratio(a):
    D1=np.abs(np.diff(a,axis=0)).mean((1,2)); D2=np.abs(a[2:]-2*a[1:-1]+a[:-2]).mean((1,2)); return D1.mean(),D2.mean(),D2.mean()/D1.mean()
R='/tmp/claude-0/media/refs/'
for lab,(f,f0,f1) in {'oracle robot hall push':('oracle',5,44),'oracle datacentre push':('oracle',450,497),'sap expo push':('sap',307,324)}.items():
    a=frames(R+f+'.mp4',1280,720,f0,f1)[:,100:500,200:800]
    print(lab,[round(float(x),3) for x in ratio(a)])
kit=sys.argv[1]
a=frames(kit,1920,1080,70,135)[:,120:520,260:900]; print('kit S1 push',[round(float(x),3) for x in ratio(a)])
a=frames(kit,1920,1080,430,452)[:,100:500,300:940]; print('kit S6 push',[round(float(x),3) for x in ratio(a)])
