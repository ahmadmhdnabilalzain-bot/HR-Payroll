"""Contact sheets of captures with a 100 px grid (page px of the 1440-wide capture), for choosing regions.
   python3 grid.py <outdir> <name> [<name> ...]"""
import sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, "..", "..", "kit", "public", "cap1x")
out = sys.argv[1]; names = sys.argv[2:]; os.makedirs(out, exist_ok=True)
for n in names:
    im = Image.open(os.path.join(PUB, n + ".jpg")).convert("RGB"); d = ImageDraw.Draw(im); W, H = im.size
    for x in range(0, W, 100): d.line([(x, 0), (x, H)], fill=(255, 0, 90), width=1); d.text((x + 2, 2), str(x), fill=(255, 0, 90))
    for y in range(0, H, 100): d.line([(0, y), (W, y)], fill=(0, 120, 255), width=1); d.text((2, y + 2), str(y), fill=(0, 120, 255))
    im.save(os.path.join(out, n + ".jpg"), quality=85)
