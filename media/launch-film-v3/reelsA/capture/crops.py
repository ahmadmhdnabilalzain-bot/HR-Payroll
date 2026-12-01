"""Cut every screen region the reels use out of its capture, one small image per region.
   python3 reelsA/capture/crops.py          reads kit/src/reelsA/Reel*.tsx, writes kit/public/reelsA/crops/<src>-<x>-<y>-<w>-<h>.png
A whole capture is 1290 x 4500 px; drawn as a CSS background the headless renderer paints it in pieces (frames with
half a screen). A region cut to its own file and drawn as an image the renderer waits for does not."""
import re, os, glob
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = os.path.join(HERE, "..", "..", "kit"); OUT = os.path.join(KIT, "public", "reelsA", "crops"); os.makedirs(OUT, exist_ok=True)
n = 0
for f in sorted(glob.glob(os.path.join(KIT, "src", "reelsA", "Reel*.tsx"))):
    s = open(f).read()
    pairs = re.findall(r'src="([\w-]+)" region=\{\[([\d, ]+)\]\}', s) + re.findall(r'later=\{\{ src: "([\w-]+)", at: [^}]*?region: \[([\d, ]+)\]', s)
    for src, r in pairs:
        x, y, w, h = [int(v) for v in r.split(",")]; im = Image.open(os.path.join(KIT, "public", "cap", src + ".png")); k = im.size[0] / 430
        im.crop((round(x * k), round(y * k), round((x + w) * k), round((y + h) * k))).convert("RGB").save(os.path.join(OUT, f"{src}-{x}-{y}-{w}-{h}.png")); n += 1
print(n, "crops in", OUT)
