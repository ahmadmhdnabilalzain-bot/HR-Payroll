"""Contact sheet of stills: python3 reelsB/tools/sheet.py <dir> <out.jpg> [cols]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
fs = sorted(glob.glob(d + "/f*.jpg")); im0 = Image.open(fs[0]); w, h = im0.size; rows = -(-len(fs) // cols)
sh = Image.new("RGB", (cols * (w + 6), rows * (h + 26)), "#222")
for i, f in enumerate(fs):
    x, y = (i % cols) * (w + 6), (i // cols) * (h + 26); sh.paste(Image.open(f), (x, y + 22)); ImageDraw.Draw(sh).text((x + 4, y + 4), os.path.basename(f)[1:5], fill="#fff")
sh.save(out, quality=86); print(out, sh.size)
