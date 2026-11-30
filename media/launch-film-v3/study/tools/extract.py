import subprocess, numpy as np, sys, json
R='/tmp/claude-0/media/refs/'
W,H=320,180
for name in ['oracle','sap','odoo']:
    p=subprocess.Popen(['nice','-n','15','ffmpeg','-v','error','-i',R+name+'.mp4','-vf',f'scale={W}:{H}:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
    buf=p.stdout.read(); p.wait()
    a=np.frombuffer(buf,np.uint8).reshape(-1,H,W,3)
    np.save(f'/tmp/claude-0/media/v3/study/npy/{name}.npy',a)
    print(name,a.shape)
