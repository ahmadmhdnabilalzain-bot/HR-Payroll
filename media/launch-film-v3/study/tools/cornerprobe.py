import subprocess, numpy as np, sys
mp4=sys.argv[1]; frames=[int(x) for x in sys.argv[2].split(',')]
for n in frames:
    p=subprocess.run(['ffmpeg','-v','error','-i',mp4,'-vf',f'select=eq(n\\,{n})','-frames:v','1','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True)
    g=np.frombuffer(p.stdout,np.uint8).reshape(1080,1920).astype(float)
    print(n,'corners tl,tr,bl,br mean:',[round(g[s].mean(),1) for s in (np.s_[0:200,0:200],np.s_[0:200,1720:1920],np.s_[880:1080,0:200],np.s_[880:1080,1720:1920])],' centre-left strip x 0-60:',round(g[400:700,0:60].mean(),1))
