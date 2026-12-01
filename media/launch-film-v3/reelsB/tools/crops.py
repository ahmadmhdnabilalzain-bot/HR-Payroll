"""Cut every screen region a reel uses out of its capture, at twice size, into kit/public/rb/c/<src>_<x>_<y>_<w>_<h>.png.
A small image in an <Img> is waited for by the renderer; the full 2880 px capture as a CSS background was painted half
loaded on scattered frames.      python3 reelsB/tools/crops.py reel4 [reel5 reel6]     (run from media/launch-film-v3)"""
import re, sys, os
from PIL import Image
os.makedirs("kit/public/rb/c", exist_ok=True)
for r in sys.argv[1:]:
    s = open(f"kit/src/reelsB/{r}.ts").read(); n = 0
    for src, x, y, w, h in re.findall(r'src: "([\w-]+)", region: \[(\d+), (\d+), (\d+), (\d+)\]', s):
        x, y, w, h = map(int, (x, y, w, h)); im = Image.open(f"kit/public/cap/{src}.png").convert("RGB"); k = im.size[0] / 1440
        im.crop((round(x * k), round(y * k), round((x + w) * k), round((y + h) * k))).save(f"kit/public/rb/c/{src}_{x}_{y}_{w}_{h}.png"); n += 1
    print(r, n, "crops")
