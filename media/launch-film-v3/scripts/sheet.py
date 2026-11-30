"""Contact sheet of PNGs in a folder: python3 -I scripts/sheet.py DIR OUT.png [cols] [thumb_w]"""
import glob, os, sys
from PIL import Image, ImageDraw

d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
W = int(sys.argv[4]) if len(sys.argv) > 4 else 640
fs = sorted(glob.glob(os.path.join(d, "*.png")))
ims = []
for f in fs:
    im = Image.open(f).convert("RGB")
    im.thumbnail((W, int(W * 0.625)))
    ims.append((os.path.basename(f), im))
H = int(W * 0.625)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * (H + 18)), "#333")
dr = ImageDraw.Draw(sheet)
for i, (n, im) in enumerate(ims):
    x, y = (i % cols) * W, (i // cols) * (H + 18)
    sheet.paste(im, (x, y + 18))
    dr.text((x + 4, y + 3), n, fill="white")
sheet.save(out)
print(sheet.size)
