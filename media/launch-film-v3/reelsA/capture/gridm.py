"""Sheets of phone-width captures with a 100 px grid, several side by side.  python3 gridm.py <out.jpg> <name> ..."""
import sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, "..", "..", "kit", "public", "cap1x")
ims = []
for n in sys.argv[2:]:
    im = Image.open(os.path.join(PUB, n + ".jpg")).convert("RGB"); d = ImageDraw.Draw(im); W, H = im.size
    for y in range(0, H, 100): d.line([(0, y), (W, y)], fill=(0, 120, 255), width=1); d.text((2, y + 2), str(y), fill=(0, 120, 255))
    d.text((120, 2), n, fill=(255, 0, 90)); ims.append(im)
sh = Image.new("RGB", (sum(i.size[0] for i in ims) + 6 * len(ims), max(i.size[1] for i in ims)), (255, 0, 90)); x = 0
for i in ims: sh.paste(i, (x, 0)); x += i.size[0] + 6
sh.save(sys.argv[1], quality=85)
