"""Review montage of captures: python3 -I scripts/peek.py out.png name1 name2 ... (names in kit/public/cap, without .png).
Each capture is drawn at 960 px wide with a 100 px page grid labelled along the edges, so crop rectangles can be read off."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out, names = sys.argv[1], sys.argv[2:]
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
tiles = []
for n in names:
    im = Image.open(os.path.join(ROOT, "kit/public/cap", n + ".png")).convert("RGB")
    pw = im.width // 2; s = 960 / pw if pw > 600 else 1.0
    im = im.resize((int(pw * s), int(im.height / 2 * s)), Image.LANCZOS); d = ImageDraw.Draw(im)
    for x in range(0, pw, 100):
        d.line([(x * s, 0), (x * s, 8)], fill="#d00"); d.text((x * s + 2, 8), str(x), fill="#d00", font=f)
    for y in range(0, im.height, 1):
        pass
    for y in range(0, int(im.height / s), 100):
        d.line([(0, y * s), (8, y * s)], fill="#d00"); d.text((10, y * s - 5), str(y), fill="#d00", font=f)
    d.text((im.width - 230, im.height - 16), n, fill="#d00", font=f)
    tiles.append(im)
cols = 2 if len(tiles) > 1 else 1
w = max(t.width for t in tiles); h = max(t.height for t in tiles)
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (w + 8), rows * (h + 8)), "#333")
for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * (w + 8), (i // cols) * (h + 8)))
sheet.save(out)
