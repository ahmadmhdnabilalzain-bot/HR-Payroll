"""bc_preview.py - judge 3D-B / 3D-C renders the way the compositor will show them.

  python3 bc_preview.py over  BEAUTY.png [GLASS.png] OUT.png
        beauty over ink #10151c (+ optional glass pass with a 'screen' blend, as-is)
  python3 bc_preview.py pin   BEAUTY.png GLASS.png|- CORNERS.json FRAME KEY UI.png OUT.png
        warp UI.png onto the exported corners (perspective), with the rounded-corner mask,
        multiply the beauty over it, screen-add the glass pass, put over ink.
        KEY = panel | phone (for duo json pass the key; for single variants it is ignored)
  python3 bc_preview.py sheet OUT.png IMG1 IMG2 ...   (side-by-side contact sheet)

Needs Pillow + numpy only (no bpy).
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

INK = np.array([0x10, 0x15, 0x1c], dtype=np.float64) / 255.0


def load_rgba(p):
    im = Image.open(p)
    a = np.asarray(im).astype(np.float64)
    a /= 65535.0 if a.max() > 255 else 255.0
    if im.mode in ("I;16", "I"):
        a = a[..., None].repeat(4, -1)
    if a.shape[-1] == 3:
        a = np.concatenate([a, np.ones(a.shape[:2] + (1,))], -1)
    return a


def to_img(rgb):
    return Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8))


def over_ink(beauty, glass=None, ui_layer=None):
    """Blender writes straight (un-premultiplied) alpha to PNG."""
    rgb, a = beauty[..., :3], beauty[..., 3:4]
    out = INK * (1 - a) + rgb * a
    return out


def perspective_coeffs(src, dst):
    """Coefficients for PIL Image.transform(PERSPECTIVE): maps output (dst) -> input (src)."""
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def rounded_mask(w, h, r):
    ss = 4
    m = Image.new("L", (w * ss, h * ss), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], radius=r * ss, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def pin(beauty_p, glass_p, corners_p, frame, key, ui_p, out_p):
    beauty = load_rgba(beauty_p)
    H, W = beauty.shape[:2]
    J = json.load(open(corners_p))
    c = J["frames"][str(frame)]
    if isinstance(c, dict):
        c = c[key]
    dst = [(x * W, y * H) for x, y in c]
    ui = Image.open(ui_p).convert("RGB")
    uw, uh = ui.size
    rfrac = J.get("screen_corner_radius_frac_of_width", {}).get(key, 0.0)
    mask = rounded_mask(uw, uh, int(round(rfrac * uw)))
    uirgba = ui.copy(); uirgba.putalpha(mask)
    src = [(0, 0), (uw, 0), (uw, uh), (0, uh)]
    co = perspective_coeffs(src, dst)
    # supersample the warp 2x for clean edges
    big = uirgba.transform((W * 2, H * 2), Image.PERSPECTIVE,
                           perspective_coeffs(src, [(x * 2, y * 2) for x, y in dst]),
                           Image.BICUBIC)
    warped = np.asarray(big.resize((W, H), Image.LANCZOS)).astype(np.float64) / 255.0
    base = over_ink(beauty)
    ua = warped[..., 3:4]
    paper = np.array([0xf4, 0xf6, 0xf8]) / 255.0
    shade = np.clip(beauty[..., :3] / paper, 0, 1)          # multiply layer, normalised to paper
    ui_lit = warped[..., :3] * shade
    out = base * (1 - ua) + ui_lit * ua
    if glass_p and glass_p != "-":
        g = load_rgba(glass_p)
        gl = g[..., :3] * g[..., 3:4] * ua
        out = 1 - (1 - out) * (1 - gl)                     # screen blend
    to_img(out).save(out_p)


def over(beauty_p, glass_p, out_p):
    beauty = load_rgba(beauty_p)
    out = over_ink(beauty)
    if glass_p:
        g = load_rgba(glass_p)
        gl = g[..., :3] * g[..., 3:4]
        out = 1 - (1 - out) * (1 - gl)
    to_img(out).save(out_p)


def sheet(out_p, paths):
    ims = [Image.open(p).convert("RGB") for p in paths]
    w = sum(i.width for i in ims); h = max(i.height for i in ims)
    s = Image.new("RGB", (w + 4 * (len(ims) - 1), h), (60, 60, 60))
    x = 0
    for i in ims:
        s.paste(i, (x, 0)); x += i.width + 4
    s.save(out_p)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "over":
        args = sys.argv[2:]
        if len(args) == 2:
            over(args[0], None, args[1])
        else:
            over(args[0], args[1], args[2])
    elif cmd == "pin":
        pin(*sys.argv[2:9])
    elif cmd == "sheet":
        sheet(sys.argv[2], sys.argv[3:])
