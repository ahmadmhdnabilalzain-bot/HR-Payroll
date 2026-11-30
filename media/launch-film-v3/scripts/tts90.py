"""Voice stem and word timings for the 90-second master (Kokoro am_fenrir, en-us).

Run: python3 -I scripts/tts90.py          (models in /tmp/claude-0/media/tts-models)
In : master90/script.json  scenes with fixed start/end (the strategy's timecodes); lines are placed in order inside
     their scene: first at start + lead, each next after `gap` seconds. A line that overruns its scene is an error.
Out: master90/vo.json (committed: per-line and per-word timings, seconds from film start),
     kit/src/master90/vo.json (the copy the compositions import),
     $FILM_OUT/master90/vo/vo_full.wav (24 kHz mono stem, -16 LUFS; default FILM_OUT=/tmp/claude-0/media).
Word timings come from faster-whisper word alignment when its word count matches the line; otherwise from a
syllable-weighted split snapped to energy minima (the v3 method).
"""
import json, os, re, shutil, sys
import numpy as np, soundfile as sf
import pyloudnorm as pyln
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
NAME = sys.argv[1] if len(sys.argv) > 1 else "master90"   # python3 -I scripts/tts90.py main210  -> the 3:30 main film
OUT = os.path.join(os.environ.get("FILM_OUT", "/tmp/claude-0/media"), NAME, "vo"); os.makedirs(OUT, exist_ok=True)
SR = 24000
cfg = json.load(open(os.path.join(ROOT, NAME, "script.json")))
k = Kokoro("/tmp/claude-0/media/tts-models/kokoro-v1.0.onnx", "/tmp/claude-0/media/tts-models/voices-v1.0.bin")
try:
    from faster_whisper import WhisperModel
    wm = WhisperModel("small.en", device="cpu", compute_type="int8")
except Exception as e:  # alignment is optional
    print("whisper unavailable:", e); wm = None


def trim(y, thr=0.004):
    idx = np.where(np.abs(y) > thr)[0]
    return y if len(idx) == 0 else y[max(0, idx[0] - 240): idx[-1] + 480]


def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if len(w) <= 1: return 1.2
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1 and not w.endswith(("le", "ee")): n -= 1
    return max(1, n) + 0.12 * len(w) / 3


def est_times(y, words):
    d = len(y) / SR; idx = np.where(np.abs(y) > 0.01)[0]
    t0 = idx[0] / SR if len(idx) else 0.0; t1 = idx[-1] / SR if len(idx) else d
    w = np.array([syl(x) + (0.7 if x[-1] in ",.?:" else 0.0) for x in words])
    cum = np.concatenate([[0], np.cumsum(w)]) / w.sum(); pred = t0 + cum * (t1 - t0)
    hop = int(0.01 * SR); env = np.sqrt(np.convolve(y ** 2, np.ones(hop * 4) / (hop * 4), mode="same"))[::hop]
    b = [t0]
    for p in pred[1:-1]:
        c = int(p / 0.01); lo, hi = max(0, c - 9), min(len(env), c + 10); b.append((lo + int(np.argmin(env[lo:hi]))) * 0.01)
    b.append(t1)
    for i in range(1, len(b)): b[i] = max(b[i], b[i - 1] + 0.05)
    return [(b[i], b[i + 1]) for i in range(len(words))]


def whisper_times(y, say_words):
    """Start/end per spoken token, or None when the recogniser's word count differs."""
    if wm is None: return None
    y16 = np.interp(np.arange(0, len(y), SR / 16000), np.arange(len(y)), y).astype(np.float32)
    segs, _ = wm.transcribe(y16, word_timestamps=True, language="en", beam_size=5)
    ws = [w for s in segs for w in s.words]
    return [(float(w.start), float(w.end)) for w in ws] if len(ws) == len(say_words) else None


full = np.zeros(int(cfg["total"] * SR), dtype=np.float32)
lines, bad, aligned = [], [], 0
for sc in cfg["scenes"]:
    cursor = sc["start"] + sc.get("lead", 0.4)
    for i, ln in enumerate(sc["lines"]):
        if i > 0: cursor += ln.get("gap", 0.4)
        say = ln.get("say", ln["text"])
        y, sr = k.create(say, voice=cfg["voice"], speed=ln.get("spd", cfg["speed"]), lang=cfg["lang"]); assert sr == SR
        y = trim(y.astype(np.float32)).copy(); d = len(y) / SR
        fi, fo = min(len(y) // 4, int(0.010 * SR)), min(len(y) // 4, int(0.025 * SR))      # every line fades in and out: no hard edge
        y[:fi] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(fi) / fi)).astype(np.float32); y[-fo:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(fo) / fo)).astype(np.float32)
        words = ln["text"].split()
        wt = whisper_times(y, say.split()) if len(say.split()) == len(words) else None
        if wt: aligned += 1
        else: wt = est_times(y, words)
        a = int(cursor * SR); full[a:a + len(y)] += y[: len(full) - a]
        lines.append({"id": ln["id"], "scene": sc["id"], "text": ln["text"], "start": round(cursor, 3), "end": round(cursor + d, 3),
                      "words": [{"w": w, "s": round(cursor + s, 3), "e": round(cursor + e, 3)} for w, (s, e) in zip(words, wt)]})
        cursor += d
    slack = sc["end"] - cursor
    print(f'{sc["id"]} {sc["start"]:5.1f}-{sc["end"]:5.1f}  speech ends {cursor:6.2f}  slack {slack:5.2f}')
    if slack < 0.25: bad.append(sc["id"])
meter = pyln.Meter(SR); loud = meter.integrated_loudness(full); full *= 10 ** ((-16 - loud) / 20)
peak = float(np.abs(full).max())
if peak > 0.89: full *= 0.89 / peak
sf.write(os.path.join(OUT, "vo_full.wav"), full, SR)
doc = {"voice": cfg["voice"], "fps": cfg["fps"], "total": cfg["total"], "totalFrames": int(round(cfg["total"] * cfg["fps"])),
       "scenes": [{"id": s["id"], "name": s["name"], "start": s["start"], "end": s["end"]} for s in cfg["scenes"]], "lines": lines}
json.dump(doc, open(os.path.join(ROOT, NAME, "vo.json"), "w"), indent=1)
dst = os.path.join(ROOT, "kit", "src", NAME); os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(ROOT, NAME, "vo.json"), os.path.join(dst, "vo.json"))
n = sum(len(l["text"].split()) for l in lines)
print("words", n, "| lines aligned by whisper", aligned, "of", len(lines), "| LUFS in", round(loud, 1))
if bad: print("OVERRUN OR TIGHT:", bad); sys.exit(1)
