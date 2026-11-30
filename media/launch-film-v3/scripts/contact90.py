"""Contact sheets for the 90-second master's stills.
python3 -I scripts/contact90.py [stillsDir] [--part N]
Writes contact-sheet.png (every shot numbered, start time, length, the words spoken over it and the on-screen copy)
and key-shots.png (six key shots at their full 1280x720; choose with KEY=7,16,18,29,33,48).
--part N writes review-N.png instead: 12 stills per sheet at 640 px, for looking closely."""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PART = int(sys.argv[sys.argv.index("--part") + 1]) if "--part" in sys.argv else 0
args = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and sys.argv[i - 1] != "--part"]
D = args[0] if args else os.path.join(ROOT, "stills", "master90")
jobs = [j for j in json.load(open(os.path.join(D, "stills.json"))) if os.path.exists(os.path.join(D, j["name"]))]
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf"
BG, INK, MUTE = "#e4e6e9", "#10151c", "#5b6068"
SCN = ["", "The world of business", "The reveal", "People, meetings, tasks", "The PRO round trip", "The payroll moment", "Every number has a reason", "The finance desk", "One company, many views", "Brand finale"]

def sheet(items, cols, W, out, big=False):
    H = W * 9 // 16; cap = 96 if not big else 70; gap = 16
    f1 = ImageFont.truetype(F % "-Bold", 17 if not big else 20); f2 = ImageFont.truetype(F % "", 15 if not big else 18)
    rows = (len(items) + cols - 1) // cols
    im = Image.new("RGB", (cols * (W + gap) + gap, rows * (H + cap + gap) + gap), BG); d = ImageDraw.Draw(im)
    for i, j in enumerate(items):
        t = Image.open(os.path.join(D, j["name"])).convert("RGB")
        if t.width != W: t = t.resize((W, H), Image.LANCZOS)
        x, y = gap + (i % cols) * (W + gap), gap + (i // cols) * (H + cap + gap)
        im.paste(t, (x, y)); s = j["start"]
        d.text((x, y + H + 5), f"{j['nn']:02d}  {int(s // 60)}:{s % 60:04.1f}  {j['len']:.1f}s  scene {j['scene']:02d} · {SCN[j['scene']]}", fill=INK, font=f1)
        say = "“" + j["say"] + "”" if j["say"] else "(no voice)"
        lines = textwrap.wrap(say, W // 9)[:2]
        if j.get("copy"): lines.append("On screen: " + j["copy"])
        for k, ln in enumerate(lines[:3]): d.text((x, y + H + 29 + k * 20), ln, fill=MUTE if ln.startswith("On screen") else INK, font=f2)
    im.save(out, optimize=True); print(out, im.size, len(items))

if PART:
    n = PART; sheet(jobs[(n - 1) * 12: n * 12], 3, 640, os.path.join(os.environ.get("REVIEW_OUT", D), f"review-{n}.png"))
else:
    sheet(jobs, 4, 480, os.path.join(D, "contact-sheet.png"))
    want = [int(x) for x in os.environ.get("KEY", "7,16,18,29,33,48").split(",")]
    by = {j["nn"]: j for j in jobs}
    sheet([by[n] for n in want if n in by], 2, 1280, os.path.join(D, "key-shots.png"), big=True)
