"""Contact sheet (every shot numbered, with its start time, length and the words spoken over it) and a zoom-check sheet
(six representative stills at their full 1280x720), then palette-quantise the PNGs (UI is flat colour; keeps them small).
python3 -I scripts/contact.py [stillsDir]   (reads stills/stills.json written by kit/scripts/stills.mjs)"""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "stills")
jobs = json.load(open(os.path.join(D, "stills.json")))
fp = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
fb = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
f1 = ImageFont.truetype(fb, 19)
f2 = ImageFont.truetype(fp, 17)

cols, W, H, CAP = 4, 470, 264, 84
rows = (len(jobs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (W + 14) + 14, rows * (H + CAP + 12) + 14), "#e9e6df")
dr = ImageDraw.Draw(sheet)
for i, j in enumerate(jobs):
    im = Image.open(os.path.join(D, j["name"])).convert("RGB").resize((W, H), Image.LANCZOS)
    x, y = 14 + (i % cols) * (W + 14), 14 + (i // cols) * (H + CAP + 12)
    sheet.paste(im, (x, y))
    t = j["start"]
    dr.text((x, y + H + 4), f"{j['nn']:02d}  {int(t // 60)}:{t % 60:04.1f}  {j['len']:.1f}s  {j['scene']}", fill="#15140f", font=f1)
    say = j["say"] or "(no voice)"
    for k, ln in enumerate(textwrap.wrap(say, 52)[:2]):
        dr.text((x, y + H + 30 + k * 21), ln, fill="#46443c", font=f2)
sheet.save(os.path.join(D, "contact-sheet.png"), optimize=True)

# zoom check: six representative shots at full size (2 x 3)
want = [int(n) for n in os.environ.get("ZOOM", "50,63,74,92,71,38").split(",")]
by = {j["nn"]: j for j in jobs}
zs = Image.new("RGB", (1280 * 2 + 30, 720 * 3 + 40), "#e9e6df")
for k, n in enumerate(want):
    im = Image.open(os.path.join(D, by[n]["name"])).convert("RGB")
    zs.paste(im, (10 + (k % 2) * 1290, 10 + (k // 2) * 730))
zs.save(os.path.join(D, "zoom-check.png"), optimize=True)

for f in os.listdir(D):
    if f.endswith(".png") and f not in ("contact-sheet.png", "zoom-check.png"):
        q = Image.open(os.path.join(D, f)).convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        q.save(os.path.join(D, f), optimize=True)
print(sheet.size, len(jobs), "stills")
