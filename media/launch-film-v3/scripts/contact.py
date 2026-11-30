"""Contact sheet of the per-shot stills with scene numbers and the sentence spoken at that moment, then palette-quantise
the PNGs (UI is flat colour; keeps the committed stills small).
python3 -I scripts/contact.py [stillsDir]   (reads stills/stills.json written by kit/scripts/stills.mjs and vo/vo.json)"""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "stills")
jobs = [j for j in json.load(open(os.path.join(D, "stills.json"))) if not j.get("tr")]
vo = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
fp = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
f1 = ImageFont.truetype(fp, 20) if os.path.exists(fp) else ImageFont.load_default()
f2 = ImageFont.truetype(fp, 17) if os.path.exists(fp) else ImageFont.load_default()


def spoken(tt):
    for l in vo["lines"]:
        if l["start"] - 0.3 <= tt <= l["end"] + 0.8:
            sent, cur = [], []
            for w in l["words"]:
                cur.append(w)
                if w["w"][-1] in ".?":
                    sent.append(cur)
                    cur = []
            if cur:
                sent.append(cur)
            best = l["text"]
            for sn in sent:
                if sn[0]["s"] - 0.3 <= tt <= sn[-1]["e"] + 0.8:
                    best = " ".join(w["w"] for w in sn)
            return best
    return "(no voice)"


cols, W, H, CAP = 3, 620, 349, 100
rows = (len(jobs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (W + 16) + 16, rows * (H + CAP + 16) + 16), "#e9e6df")
dr = ImageDraw.Draw(sheet)
for i, j in enumerate(jobs):
    im = Image.open(os.path.join(D, j["name"])).convert("RGB").resize((W, H), Image.LANCZOS)
    x, y = 16 + (i % cols) * (W + 16), 16 + (i // cols) * (H + CAP + 16)
    sheet.paste(im, (x, y))
    tt = j["frame"] / 30
    dr.text((x, y + H + 4), f"{int(j['nn'])}.{j.get('shot', 1)}  {j['scene']}   ({int(tt // 60)}:{tt % 60:04.1f})", fill="#15140f", font=f1)
    for k, ln in enumerate(textwrap.wrap(spoken(tt), 60)[:3]):
        dr.text((x, y + H + 30 + k * 21), ln, fill="#46443c", font=f2)
sheet.save(os.path.join(D, "contact-sheet.png"), optimize=True)
for f in os.listdir(D):
    if f.endswith(".png") and f != "contact-sheet.png":
        q = Image.open(os.path.join(D, f)).convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        q.save(os.path.join(D, f), optimize=True)
print(sheet.size, len(jobs), "stills")
