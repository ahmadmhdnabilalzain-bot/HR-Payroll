from PIL import Image
import numpy as np
for f,l in enumerate(['plain Stage','transformed wrapper','shadowed sibling','PushSlide last frame (p=1, no blur)']):
    a=np.asarray(Image.open(f'/tmp/claude-0/media/v3/kitstills/GroundTest-{f}.png').convert('L')).astype(float)
    print(l,'corner mean',a[0:200,0:200].mean().round(2),'centre-left',a[400:700,0:60].mean().round(2),'distinct levels in 200x200 corner',len(set(a[0:200,0:200].ravel().tolist())))
