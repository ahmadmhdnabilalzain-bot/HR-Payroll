"""Glitch audit for a rendered cut.   python3 scripts/audit_video.py <video.mp4> [outdir]
1. frame rate and frame count (ffprobe)            2. repeated frames (mpdecimate), target under 3 %
3. frame-difference spikes: a single frame that differs sharply from both neighbours while the neighbours agree
   with each other (a pop, a texture swap, a flash). Hard cuts are one-sided and are not flagged.
4. a contact sheet of the five frames around every flagged frame, for the eye."""
import subprocess, sys, os, numpy as np
from PIL import Image
v = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.splitext(v)[0] + "_audit"; os.makedirs(out, exist_ok=True)
pr = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=r_frame_rate,nb_read_frames", "-of", "csv=p=0", v], capture_output=True, text=True).stdout.strip()
dec = subprocess.run(["ffmpeg", "-hide_banner", "-i", v, "-vf", "mpdecimate", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
kept = int([x for x in dec.replace("\r", "\n").split("\n") if x.startswith("frame=")][-1].split("=")[1].split()[0])
w, h = 320, 180
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", v, "-vf", f"scale={w}:{h},format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.int16); n = len(F)
d1 = np.abs(F[1:] - F[:-1]).mean((1, 2))                    # i -> i+1
d2 = np.abs(F[2:] - F[:-2]).mean((1, 2))                    # i -> i+2
flags = []; seen = set()
for m in (1, 2, 3, 4):                                      # an excursion of m frames that returns to where it was
    for i in range(1, n - m):
        if any(j in seen for j in range(i, i + m)): continue
        a = d1[i - 1]; b = d1[i + m - 1]; across = np.abs(F[i + m] - F[i - 1]).mean()
        if a > 2.5 and b > 2.5 and across < 0.4 * min(a, b):
            flags.append((i, round(float(a), 1), round(float(b), 1), round(float(across), 1))); seen.update(range(i, i + m))
            for j in range(i + 1, i + m): flags.append((j, 0.0, 0.0, 0.0))
flags.sort()
print(f"{os.path.basename(v)}: {pr} | unique {kept}/{n} = {100*kept/n:.1f}% (repeated {100-100*kept/n:.1f}%) | pops flagged: {len(flags)}")
for i, a, b, s_ in flags: print(f"  frame {i} ({i/30:.2f}s): in {a} out {b} across {s_}")
rows = []
for i, *_ in flags[:12]:
    idx = [max(0, min(n - 1, i + k)) for k in (-2, -1, 0, 1, 2)]
    rows.append(np.hstack([F[j].astype(np.uint8) for j in idx]))
if rows: Image.fromarray(np.vstack(rows)).save(os.path.join(out, "pops.png")); print("  sheet:", os.path.join(out, "pops.png"))
big = np.argsort(d1)[::-1][:16]                             # the largest changes: cuts and transitions, to look at
Image.fromarray(np.vstack([np.hstack([F[max(0, j - 1)].astype(np.uint8), F[j].astype(np.uint8), F[min(n - 1, j + 1)].astype(np.uint8), F[min(n - 1, j + 2)].astype(np.uint8)]) for j in sorted(big)])).save(os.path.join(out, "cuts.png"))
print("  largest changes at", sorted(int(j) for j in big), "->", os.path.join(out, "cuts.png"))
