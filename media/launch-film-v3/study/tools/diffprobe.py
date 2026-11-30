import subprocess, numpy as np, sys
mp4=sys.argv[1]; a,b=int(sys.argv[2]),int(sys.argv[3])
def fr(n):
    p=subprocess.run(['ffmpeg','-v','error','-i',mp4,'-vf',f'select=eq(n\\,{n})','-frames:v','1','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True)
    return np.frombuffer(p.stdout,np.uint8).reshape(1080,1920).astype(float)
A=fr(a);B=fr(b);d=B-A
dark=(A<40)&(B<40)
print('dark px share',dark.mean().round(3),'mean diff on dark px',d[dark].mean().round(2),'std',d[dark].std().round(2))
for name,sl in {'top row band':np.s_[0:100,:],'mid band':np.s_[500:600,:],'bottom band':np.s_[980:1080,:],'left col':np.s_[:,0:100],'centre col':np.s_[:,900:1000]}.items():
    m=dark[sl]; print(name,'mean diff',d[sl][m].mean().round(2) if m.any() else None)
# row profile: mean over columns of A and B at several rows (dark region)
for y in (50,300,540,800,1030):
    print('row',y,'A',A[y,:80].mean().round(1),'B',B[y,:80].mean().round(1),'| x=1850','A',A[y,1840:1900].mean().round(1),'B',B[y,1840:1900].mean().round(1))
