"""Synthesise the v3 voiceover (Kokoro, am_fenrir, en-us) as its own stem and write vo/vo.json with timings.

Run: python3 -I scripts/tts.py            (models in /tmp/claude-0/media/tts-models)
In : vo/script.json   (lines: id, scene, text, say, pre, spd)
Out: vo/vo.json (committed: per-line and per-word timings in seconds from film start, total length),
     $FILM_OUT/vo/vo_full.wav (24 kHz mono, -16 LUFS integrated; default FILM_OUT=/tmp/claude-0/media/v3),
     and kit/src/film/vo.json (copy that the compositions import).
Word timings are estimated (syllable-weighted split snapped to energy minima), as in v2.
"""
import json, os, re, shutil
import numpy as np, soundfile as sf
import pyloudnorm as pyln
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(os.environ.get("FILM_OUT", "/tmp/claude-0/media/v3"), "vo")
os.makedirs(OUT, exist_ok=True)
SR = 24000
cfg = json.load(open(os.path.join(ROOT, "vo", "script.json")))
k = Kokoro("/tmp/claude-0/media/tts-models/kokoro-v1.0.onnx", "/tmp/claude-0/media/tts-models/voices-v1.0.bin")


def trim(y, thr=0.004):
    idx = np.where(np.abs(y) > thr)[0]
    return y if len(idx) == 0 else y[max(0, idx[0] - 240): idx[-1] + 480]


def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if len(w) <= 1:
        return 1.2
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1 and not w.endswith(("le", "ee")):
        n -= 1
    return max(1, n) + 0.12 * len(w) / 3


def word_times(y, text):
    words = text.split()
    d = len(y) / SR
    idx = np.where(np.abs(y) > 0.01)[0]
    t0 = idx[0] / SR if len(idx) else 0.0
    t1 = idx[-1] / SR if len(idx) else d
    w = np.array([syl(x) + (0.7 if x[-1] in ",.?:" else 0.0) for x in words])
    cum = np.concatenate([[0], np.cumsum(w)]) / w.sum()
    pred = t0 + cum * (t1 - t0)
    hop = int(0.01 * SR)
    env = np.sqrt(np.convolve(y ** 2, np.ones(hop * 4) / (hop * 4), mode="same"))[::hop]
    bounds = [t0]
    for b in pred[1:-1]:
        c = int(b / 0.01)
        lo, hi = max(0, c - 9), min(len(env), c + 10)
        bounds.append((lo + int(np.argmin(env[lo:hi]))) * 0.01)
    bounds.append(t1)
    for i in range(1, len(bounds)):
        bounds[i] = max(bounds[i], bounds[i - 1] + 0.05)
    return [(words[i], bounds[i], bounds[i + 1]) for i in range(len(words))]


parts = [np.zeros(int(cfg["lead"] * SR), dtype=np.float32)]
cursor = cfg["lead"]
lines = []
for i, ln in enumerate(cfg["lines"]):
    gap = ln.get("pre", 0.4) + cfg.get("padAll", 0.0) if i > 0 else 0.0
    parts.append(np.zeros(int(gap * SR), dtype=np.float32))
    cursor += gap
    y, sr = k.create(ln["say"], voice=cfg["voice"], speed=ln.get("spd", cfg["speed"]), lang=cfg["lang"])
    assert sr == SR
    y = trim(y.astype(np.float32))
    d = len(y) / SR
    wt = word_times(y, ln["text"])
    lines.append({"id": ln["id"], "scene": ln["scene"], "text": ln["text"], "start": round(cursor, 3), "end": round(cursor + d, 3),
                  "words": [{"w": w, "s": round(cursor + a, 3), "e": round(cursor + b, 3)} for w, a, b in wt]})
    parts.append(y)
    cursor += d
parts.append(np.zeros(int(cfg["tail"] * SR), dtype=np.float32))
total = cursor + cfg["tail"]
full = np.concatenate(parts)
meter = pyln.Meter(SR)
loud = meter.integrated_loudness(full)
full = full * (10 ** ((-16 - loud) / 20))
peak = float(np.abs(full).max())
if peak > 0.89:
    full *= 0.89 / peak
sf.write(os.path.join(OUT, "vo_full.wav"), full, SR)
doc = {"voice": cfg["voice"], "fps": 30, "total": round(total, 3), "totalFrames": int(round(total * 30)), "lines": lines}
json.dump(doc, open(os.path.join(ROOT, "vo", "vo.json"), "w"), indent=1)
os.makedirs(os.path.join(ROOT, "kit", "src", "film"), exist_ok=True)
shutil.copy(os.path.join(ROOT, "vo", "vo.json"), os.path.join(ROOT, "kit", "src", "film", "vo.json"))
# shot cuts per scene, keyed to sentence starts (order.json: shots, at = sentence index each shot starts on)
order = json.load(open(os.path.join(ROOT, "kit", "src", "film", "order.json")))
cuts = {}
for o in order:
    ls = [l for l in lines if l["scene"] == o["id"]]
    if not ls:
        continue
    sent = []
    for l in ls:
        new = True
        for w in l["words"]:
            if new:
                sent.append(w["s"])
            new = w["w"][-1] in ".?"
    s0 = ls[0]["start"] - 0.6
    n = o.get("shots", 1)
    at = o.get("at")
    c = []
    for k in range(1, n):
        if at and at[k] < len(sent):
            c.append(round(sent[at[k]] - 0.25, 3))
        else:
            c.append(round(s0 + (ls[-1]["end"] + 0.6 - s0) * k / n, 3))
    cuts[o["id"]] = {"start": round(s0, 3), "cuts": c}
json.dump(cuts, open(os.path.join(ROOT, "kit", "src", "film", "cuts.json"), "w"), indent=1)
words = sum(len(l["text"].split()) for l in lines)
print("total", round(total, 1), "s; spoken words", words, "; first/last line", lines[0]["start"], lines[-1]["end"], "; LUFS in", round(loud, 1))
