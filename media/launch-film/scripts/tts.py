"""Synthesise the voiceover per line, assemble per scene, write timeline.json.

Run: python3 scripts/tts.py [voice]   (models in /tmp/claude-0/media/tts)
Output: /tmp/claude-0/media/vo/<scene>.wav, vo_full.wav (24 kHz mono), and
src/timeline.json (scene start/length in seconds and frames, line timings).
"""
import json, os, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = "/tmp/claude-0/media/vo"
os.makedirs(OUT, exist_ok=True)
FPS = 30
GAP_LINE = 0.38  # breath between lines
SR = 24000

cfg = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
voice = sys.argv[1] if len(sys.argv) > 1 else cfg["voice"]
k = Kokoro("/tmp/claude-0/media/tts/kokoro-v1.0.onnx", "/tmp/claude-0/media/tts/voices-v1.0.bin")

def trim(y, thr=0.004):
    idx = np.where(np.abs(y) > thr)[0]
    if len(idx) == 0:
        return y
    return y[max(0, idx[0] - 240): idx[-1] + 480]

t = 0.0
timeline = []
full = []
for sc in cfg["scenes"]:
    parts = [np.zeros(int(sc["lead"] * SR), dtype=np.float32)]
    cursor = sc["lead"]
    lines_out = []
    for i, ln in enumerate(sc["lines"]):
        y, sr = k.create(ln["say"], voice=voice, speed=cfg["speed"], lang="en-gb")
        assert sr == SR
        y = trim(y.astype(np.float32))
        d = len(y) / SR
        lines_out.append({"text": ln["text"], "start": t + cursor, "end": t + cursor + d, "rel": cursor})
        parts.append(y)
        cursor += d
        if i < len(sc["lines"]) - 1:
            gap = GAP_LINE + (0.12 if ln["text"].endswith(".") and len(ln["text"]) > 40 else 0)
            parts.append(np.zeros(int(gap * SR), dtype=np.float32))
            cursor += gap
    parts.append(np.zeros(int(sc["tail"] * SR), dtype=np.float32))
    cursor += sc["tail"]
    frames = int(np.ceil(cursor * FPS))
    cursor_f = frames / FPS
    y_sc = np.concatenate(parts)
    pad = int(round(cursor_f * SR)) - len(y_sc)
    if pad > 0:
        y_sc = np.concatenate([y_sc, np.zeros(pad, dtype=np.float32)])
    sf.write(f"{OUT}/{sc['id']}.wav", y_sc, SR)
    timeline.append({"id": sc["id"], "start": t, "startFrame": int(round(t * FPS)), "dur": cursor_f,
                     "frames": frames, "lines": lines_out})
    full.append(y_sc)
    t += cursor_f

full = np.concatenate(full)
sf.write(f"{OUT}/vo_full.wav", full, SR)
json.dump({"fps": FPS, "total": t, "totalFrames": int(round(t * FPS)), "scenes": timeline},
          open(os.path.join(ROOT, "src", "timeline.json"), "w"), indent=1)
print("voice", voice, "total seconds", round(t, 2), "frames", int(round(t * FPS)))
for s in timeline:
    print(s["id"], round(s["start"], 1), round(s["dur"], 1))
