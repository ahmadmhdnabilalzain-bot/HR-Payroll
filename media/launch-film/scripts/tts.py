"""Synthesise the voiceover per line, assemble per scene, write timeline.json (with word timings).

Run: python3 scripts/tts.py [voice]   (models in /tmp/claude-0/media/tts)
Output dir: $FILM_OUT (default /tmp/claude-0/media/v2): vo/<scene>.wav, vo/vo_full.wav (24 kHz mono)
and src/timeline.json (scene start/length in seconds and frames, line timings, word timings).

Per-line fields in vo/vo.json: say (what is synthesised), spd (speed override), pre (pause before, s).
Word timings are estimated: syllable-weighted split of the measured line, each boundary snapped to the
nearest energy minimum (+-90 ms). Whisper small.en is used in verify_vo.py to check what was said.
"""
import json, os, re, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(os.environ.get("FILM_OUT", "/tmp/claude-0/media/v2"), "vo")
os.makedirs(OUT, exist_ok=True)
FPS = 30
GAP_LINE = 0.38
SR = 24000

cfg = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
voice = sys.argv[1] if len(sys.argv) > 1 else cfg["voice"]
k = Kokoro("/tmp/claude-0/media/tts/kokoro-v1.0.onnx", "/tmp/claude-0/media/tts/voices-v1.0.bin")


def trim(y, thr=0.004):
    idx = np.where(np.abs(y) > thr)[0]
    if len(idx) == 0:
        return y
    return y[max(0, idx[0] - 240): idx[-1] + 480]


def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if len(w) <= 1:
        return 1.2
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1 and not w.endswith(("le", "ee")):
        n -= 1
    return max(1, n) + 0.12 * len(w) / 3


def word_times(y, text):
    """Return [(word, start, end)] in seconds within y."""
    words = text.split()
    d = len(y) / SR
    # speech extent
    idx = np.where(np.abs(y) > 0.01)[0]
    t0 = idx[0] / SR if len(idx) else 0.0
    t1 = idx[-1] / SR if len(idx) else d
    w = np.array([syl(x) + (0.7 if x[-1] in ",.?:" else 0.0) for x in words])
    cum = np.concatenate([[0], np.cumsum(w)]) / w.sum()
    pred = t0 + cum * (t1 - t0)
    hop = int(0.01 * SR)
    env = np.sqrt(np.convolve(y ** 2, np.ones(hop * 4) / (hop * 4), mode="same"))
    env = env[::hop]
    bounds = [t0]
    for b in pred[1:-1]:
        c = int(b / 0.01)
        lo, hi = max(0, c - 9), min(len(env), c + 10)
        j = lo + int(np.argmin(env[lo:hi]))
        bounds.append(j * 0.01)
    bounds.append(t1)
    for i in range(1, len(bounds)):  # monotone
        bounds[i] = max(bounds[i], bounds[i - 1] + 0.05)
    return [(words[i], bounds[i], bounds[i + 1]) for i in range(len(words))]


t = 0.0
timeline = []
full = []
for sc in cfg["scenes"]:
    parts = [np.zeros(int(sc["lead"] * SR), dtype=np.float32)]
    cursor = sc["lead"]
    lines_out = []
    for i, ln in enumerate(sc["lines"]):
        if i > 0:
            gap = ln.get("pre", GAP_LINE)
            parts.append(np.zeros(int(gap * SR), dtype=np.float32))
            cursor += gap
        y, sr = k.create(ln["say"], voice=voice, speed=ln.get("spd", cfg["speed"]), lang="en-gb")
        assert sr == SR
        y = trim(y.astype(np.float32))
        d = len(y) / SR
        wt = word_times(y, ln["text"] if ln["text"].count(" ") == ln["say"].count(" ") else ln["say"])
        lines_out.append({"text": ln["text"], "start": t + cursor, "end": t + cursor + d, "rel": cursor, "grp": ln.get("grp"),
                          "words": [{"w": w, "s": round(cursor + a, 3), "e": round(cursor + b, 3)} for w, a, b in wt]})
        parts.append(y)
        cursor += d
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
