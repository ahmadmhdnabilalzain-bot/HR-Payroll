from PIL import Image
import numpy as np, sys
fs=[int(x) for x in sys.argv[1].split(',')]
for f in fs:
    A=np.asarray(Image.open(f'/tmp/claude-0/media/v3/kitstills/KitReel-{f}.png').convert('RGB')).astype(float)
    out={}
    for lab,sl in {'tl':np.s_[0:200,0:200],'top mid':np.s_[0:60,800:1100],'left mid':np.s_[500:600,0:60],'bottom mid':np.s_[1020:1080,800:1100]}.items():
        out[lab]=A[sl].mean((0,1)).round(1).tolist()
    print(f,out)
