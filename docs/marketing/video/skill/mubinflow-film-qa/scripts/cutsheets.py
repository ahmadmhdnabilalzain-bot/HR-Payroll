"""Per-cut contact sheets: frames cut-6 to cut+6 of every cut, to be read as images by a reviewer who did not make the film.
   python3 scripts/cutsheets.py <video.mp4> <outdir> <cut frame> [<cut frame> ...]"""
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw
v, out = sys.argv[1], sys.argv[2]; cuts = [int(x) for x in sys.argv[3:]]; os.makedirs(out, exist_ok=True)
w, h = 640, 360
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", v, "-vf", f"scale={w}:{h}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3); n = len(F)
for k, c in enumerate(cuts):
    idx = [max(0, min(n - 1, c + d)) for d in range(-6, 7)]; sheet = Image.new("RGB", (5 * w, 3 * h), (20, 20, 20))
    for j, i in enumerate(idx):
        im = Image.fromarray(F[i]); ImageDraw.Draw(im).text((8, 6), f"frame {i}  {i/30:.2f}s  cut{c - i:+d}" if i != c else f"frame {i}  {i/30:.2f}s  CUT", fill=(255, 220, 0))
        sheet.paste(im, ((j % 5) * w, (j // 5) * h))
    sheet.save(os.path.join(out, f"cut{k:02d}_f{c}.jpg"), quality=88)
print(len(cuts), "sheets in", out)
