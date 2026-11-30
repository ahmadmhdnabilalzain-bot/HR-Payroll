"""Grab frames from the final MP4 at (scene, scene-relative frame) points into 2x2 sheets.
Usage: python3 scripts/grab.py out_prefix S08:520 S08:620 ..."""
import json, os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = {s["id"]: s for s in json.load(open(os.path.join(ROOT, "src", "timeline.json")))["scenes"]}
prefix, pts = sys.argv[1], sys.argv[2:]
M = "/tmp/claude-0/media"
ims = []
for i, p in enumerate(pts):
    sid, f = p.split(":")
    t = S[sid]["start"] + int(f) / 30
    out = f"{M}/fx/{prefix}{i}.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", f"{M}/MubinFlow-launch-film.mp4", "-frames:v", "1", "-vf", "scale=960:540", out])
    ims.append(Image.open(out))
w, h = ims[0].size
for k in range(0, len(ims), 4):
    grp = ims[k:k + 4]
    sh = Image.new("RGB", (w * 2 + 4, h * 2 + 4), (200, 0, 200))
    for j, im in enumerate(grp):
        sh.paste(im, ((j % 2) * (w + 4), (j // 2) * (h + 4)))
    sh.save(f"{M}/fx/{prefix}sheet{k // 4}.png")
