"""Contact sheet of the per-scene stills with scene numbers and the voiceover under each.
python3 -I scripts/contact.py [stillsDir]   (reads stills/stills.json written by kit/scripts/stills.mjs and vo/vo.json)"""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "stills")
jobs = [j for j in json.load(open(os.path.join(D, "stills.json"))) if not j.get("tr")]
vo = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
lines = {}
for l in vo["lines"]:
    lines.setdefault(l["scene"], []).append(l["text"])
fp = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
f1 = ImageFont.truetype(fp, 20) if os.path.exists(fp) else ImageFont.load_default()
f2 = ImageFont.truetype(fp, 17) if os.path.exists(fp) else ImageFont.load_default()
cols, W, H, CAP = 3, 620, 349, 120
rows = (len(jobs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (W + 16) + 16, rows * (H + CAP + 16) + 16), "#e9e6df")
dr = ImageDraw.Draw(sheet)
for i, j in enumerate(jobs):
    im = Image.open(os.path.join(D, j["name"])).convert("RGB").resize((W, H), Image.LANCZOS)
    x, y = 16 + (i % cols) * (W + 16), 16 + (i // cols) * (H + CAP + 16)
    sheet.paste(im, (x, y))
    t = f"{int(j['nn'])}. {j['scene']}  ({j['frame']/30:.1f} s)"
    dr.text((x, y + H + 4), t, fill="#15140f", font=f1)
    txt = " ".join(lines.get(j["scene"], [])) or "(no voice)"
    for k, ln in enumerate(textwrap.wrap(txt, 60)[:4]):
        dr.text((x, y + H + 30 + k * 21), ln, fill="#46443c", font=f2)
sheet.save(os.path.join(D, "contact-sheet.png"))
print(sheet.size)
