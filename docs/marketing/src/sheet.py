"""Render the PDF to PNGs and write contact sheets for visual checks.

Usage: python3 docs/marketing/src/sheet.py   (writes build/s<first>.png, three pages per sheet)
"""
import glob
import os
import subprocess

from PIL import Image

B = "docs/marketing/src/build"
for f in glob.glob(B + "/pg-*.png") + glob.glob(B + "/s*.png"):
    os.remove(f)
subprocess.run(["pdftoppm", "-r", "70", "-png", B + "/guide.pdf", B + "/pg"], check=True)
fs = sorted(glob.glob(B + "/pg-*.png"))
print(len(fs), "pages")
for a in range(0, len(fs), 3):
    ims = [Image.open(f) for f in fs[a:a + 3]]
    w, h = ims[0].size
    s = Image.new("RGB", (w * 3, h), "white")
    for k, im in enumerate(ims):
        s.paste(im, (k * w, 0))
    s.save(f"{B}/s{a + 1:02d}.png")
