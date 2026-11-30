"""PIL-rendered card faces for scene 3D-A (paper face, simple ink glyph, 1-2 word label).

Run standalone to (re)generate:  python3 cards.py  -> blender/textures/card_*.png
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
FONTS = os.path.join(REPO, "media", "launch-film-v3", "kit", "public")
TEX_DIR = os.path.join(HERE, "textures")

PX_PER_UNIT = 1800  # texture density (card units are scene metres)
SS = 2              # supersample then downsample for clean edges

PAPER = (244, 246, 248)
INK = (16, 21, 28)
G1 = (228, 230, 233)
G2 = (201, 204, 209)
G3 = (134, 140, 149)

# name, label, glyph, final width, final height (scene units)
CARDS = [
    ("payslip", "Payslip", "payslip", 0.98, 0.56),
    ("person", "Person", "person", 0.58, 0.56),
    ("slot", "Thu 10:30", "calendar", 0.507, 0.40),
    ("case", "PRO-0001", "case", 0.507, 0.40),
    ("journal", "Journal", "journal", 0.506, 0.40),
]


def font(weight, size):
    return ImageFont.truetype(os.path.join(FONTS, f"IBMPlexSans-{weight}.ttf"), size)


def glyph(d, kind, x, y, s, stroke):
    """Draw a line glyph in a box of size s at (x, y) (top-left)."""
    w = stroke
    if kind == "person":
        r = s * 0.2
        cx = x + s / 2
        d.ellipse([cx - r, y + s * 0.1, cx + r, y + s * 0.1 + 2 * r], outline=INK, width=w)
        d.arc([x + s * 0.12, y + s * 0.6, x + s * 0.88, y + s * 1.35], 180, 360, fill=INK, width=w)
    elif kind == "calendar":
        d.rounded_rectangle([x + s * 0.08, y + s * 0.18, x + s * 0.92, y + s * 0.92],
                            radius=s * 0.08, outline=INK, width=w)
        d.line([x + s * 0.08, y + s * 0.38, x + s * 0.92, y + s * 0.38], fill=INK, width=w)
        for fx in (0.3, 0.7):
            d.line([x + s * fx, y + s * 0.06, x + s * fx, y + s * 0.26], fill=INK, width=w)
        d.rounded_rectangle([x + s * 0.56, y + s * 0.56, x + s * 0.76, y + s * 0.76],
                            radius=s * 0.03, fill=INK)
    elif kind == "case":
        d.line([x + s * 0.18, y + s * 0.06, x + s * 0.62, y + s * 0.06], fill=INK, width=w)
        d.line([x + s * 0.62, y + s * 0.06, x + s * 0.84, y + s * 0.28], fill=INK, width=w)
        d.line([x + s * 0.84, y + s * 0.28, x + s * 0.84, y + s * 0.94], fill=INK, width=w)
        d.line([x + s * 0.84, y + s * 0.94, x + s * 0.18, y + s * 0.94], fill=INK, width=w)
        d.line([x + s * 0.18, y + s * 0.94, x + s * 0.18, y + s * 0.06], fill=INK, width=w)
        d.line([x + s * 0.62, y + s * 0.06, x + s * 0.62, y + s * 0.28], fill=INK, width=w)
        d.line([x + s * 0.62, y + s * 0.28, x + s * 0.84, y + s * 0.28], fill=INK, width=w)
        for fy in (0.52, 0.68):
            d.line([x + s * 0.32, y + s * fy, x + s * 0.7, y + s * fy], fill=INK, width=w)
    elif kind == "payslip":
        d.rounded_rectangle([x + s * 0.14, y + s * 0.04, x + s * 0.86, y + s * 0.96],
                            radius=s * 0.06, outline=INK, width=w)
        d.line([x + s * 0.3, y + s * 0.3, x + s * 0.7, y + s * 0.3], fill=INK, width=w)
        d.line([x + s * 0.3, y + s * 0.48, x + s * 0.7, y + s * 0.48], fill=INK, width=w)
        d.line([x + s * 0.3, y + s * 0.72, x + s * 0.5, y + s * 0.72], fill=INK, width=w)
        d.line([x + s * 0.58, y + s * 0.72, x + s * 0.7, y + s * 0.72], fill=INK, width=w * 2)
    elif kind == "journal":
        d.rounded_rectangle([x + s * 0.06, y + s * 0.12, x + s * 0.94, y + s * 0.88],
                            radius=s * 0.06, outline=INK, width=w)
        d.line([x + s * 0.5, y + s * 0.12, x + s * 0.5, y + s * 0.88], fill=INK, width=w)
        for fy in (0.36, 0.56):
            d.line([x + s * 0.16, y + s * fy, x + s * 0.4, y + s * fy], fill=INK, width=w)
            d.line([x + s * 0.6, y + s * fy, x + s * 0.84, y + s * fy], fill=INK, width=w)


def make_card(name, label, kind, wu, hu):
    W, H = int(wu * PX_PER_UNIT) * SS, int(hu * PX_PER_UNIT) * SS
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    u = PX_PER_UNIT * SS  # px per scene unit
    pad = 0.045 * u
    gs = 0.085 * u  # glyph box
    stroke = max(2, int(0.0075 * u))
    glyph(d, kind, pad, pad, gs, stroke)
    # label, bottom-left
    fsize = int(0.062 * u)
    f = font(600, fsize)
    base_y = H - pad * 1.15
    d.text((pad, base_y), label, font=f, fill=INK, anchor="ls")
    # quiet placeholder bars (UI-panel feel), right/top area
    bar_h = 0.012 * u
    bx0 = pad + gs + 0.04 * u
    rows = 2 if hu < 0.5 else 3
    for i in range(rows):
        by = pad + 0.012 * u + i * 0.034 * u
        bw = (W - pad - bx0) * (0.82 if i == 0 else 0.55 - 0.1 * i)
        d.rounded_rectangle([bx0, by, bx0 + bw, by + bar_h], radius=bar_h / 2,
                            fill=G1 if i else G2)
    # hairline rule above the label
    ry = base_y - fsize * 1.45
    d.line([pad, ry, W - pad, ry], fill=G1, width=max(1, int(0.002 * u)))
    if kind == "payslip":
        # a quiet trend line, echoing the Home screen's net-pay chart
        ys = [0.62, 0.58, 0.6, 0.52, 0.54, 0.47, 0.44, 0.45, 0.38, 0.36, 0.3]
        x0, x1 = bx0, W - pad
        top, bot = pad + 0.12 * u, ry - 0.05 * u
        pts = [(x0 + (x1 - x0) * i / (len(ys) - 1), top + (bot - top) * (1 - (0.7 - v) / 0.45))
               for i, v in enumerate(ys)]
        d.line(pts, fill=G3, width=max(2, int(0.004 * u)), joint="curve")
        ex, ey = pts[-1]
        r = 0.009 * u
        d.ellipse([ex - r, ey - r, ex + r, ey + r], fill=INK)
    im = im.resize((W // SS, H // SS), Image.LANCZOS)
    os.makedirs(TEX_DIR, exist_ok=True)
    path = os.path.join(TEX_DIR, f"card_{name}.png")
    im.save(path)
    return path


def make_all():
    return {c[0]: make_card(*c) for c in CARDS}


if __name__ == "__main__":
    for k, v in make_all().items():
        print(k, v)
