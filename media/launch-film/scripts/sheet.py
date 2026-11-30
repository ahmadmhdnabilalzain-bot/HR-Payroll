"""Contact sheet: python3 scripts/sheet.py out.png f1 f2 f3 f4 (2x2, each half-size still stays 960x540)."""
import sys
from PIL import Image

out, frames = sys.argv[1], sys.argv[2:]
ims = [Image.open(f"/tmp/claude-0/media/stills/f{f}.png") for f in frames]
w, h = ims[0].size
cols = 2
rows = (len(ims) + 1) // 2
sheet = Image.new("RGB", (w * cols + 4, h * rows + 4 * (rows - 1)), (200, 0, 200))
for i, im in enumerate(ims):
    sheet.paste(im, ((i % cols) * (w + 4), (i // cols) * (h + 4)))
sheet.save(out)
