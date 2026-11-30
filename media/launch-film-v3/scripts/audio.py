"""Original quiet music bed for the v3 film. numpy/scipy only: no samples, no library, no model, nothing copyrighted.

A soft pad in D (open fifths and a sus2 colour), a slow pulse of muted pluck notes from the reveal on, a low swell at the
reveal and at the close. The bed follows vo/vo.json, so it ducks under the voice and swells in the silences.
Voice stays its own stem (vo_full.wav); mix_preview.wav is voice + bed only, for checking.

Run: python3 -I scripts/audio.py     In: vo/vo.json, $FILM_OUT/vo/vo_full.wav     Out: $FILM_OUT/audio/{bed.wav, mix_preview.wav}
"""
import json, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly, lfilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILM = os.environ.get("FILM_OUT", "/tmp/claude-0/media/v3")
OUT = os.path.join(FILM, "audio")
os.makedirs(OUT, exist_ok=True)
SR = 48000
vo = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
total = vo["total"]
N = int(total * SR)
t = np.arange(N) / SR
first = {}
for l in vo["lines"]:
    first.setdefault(l["scene"], l["start"])
reveal = first["reveal"] - 0.6
close = first["close"] - 0.6

v, sr = sf.read(os.path.join(FILM, "vo", "vo_full.wav"))
v = resample_poly(v, SR, sr).astype(np.float32)
voice = np.zeros(N, dtype=np.float32)
voice[: min(N, len(v))] = v[:N]


def env(pts):
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)


def tone(f, g, det=(-6, 0, 6)):
    out = np.zeros(N, dtype=np.float32)
    idx = np.where(g > 1e-3)[0]
    if not len(idx):
        return out
    i0, i1 = idx[0], idx[-1] + 1
    tt = t[i0:i1]
    for d in det:
        ff = f * 2 ** (d / 1200)
        for k, a in [(1, 1.0), (2, 0.35), (3, 0.12), (4, 0.05)]:
            out[i0:i1] += a * np.sin(2 * np.pi * ff * k * tt + 0.7 * k + d) * g[i0:i1]
    return out


D2, A2, D3, A3, E3, FS3, CS4 = 73.42, 110.0, 146.83, 220.0, 164.81, 185.0, 277.18
cold = env([(0, 0), (3, 0.0), (reveal - 1.5, 0.0), (reveal, 0.5), (close - 1, 0.5), (close + 2, 0.7), (total - 3, 0.5), (total, 0)])
bedL = tone(D2, cold * 1.0) + tone(A2, cold * 0.8) + tone(D3, cold * 0.55)
bedL += tone(E3, env([(0, 0), (reveal + 4, 0), (reveal + 12, 0.35), (close - 2, 0.35), (close + 1, 0)])) * 0.8
bedL += tone(CS4, env([(0, 0), (first["ledger"], 0), (first["ledger"] + 6, 0.2), (close - 2, 0.2), (close + 1, 0)])) * 0.6
# the cold open: only a faint, slowly rising low note (the ruler)
bedL += tone(D2, env([(0, 0), (1, 0.2), (reveal - 1, 0.3), (reveal - 0.2, 0)])) * 0.7
# muted pluck pulse from the reveal: one note per module, on the first word of its first line
notes = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0]
pl = np.zeros(N, dtype=np.float32)
k = 0
for l in vo["lines"]:
    if l["scene"] in ("open", "close"):
        continue
    if l["id"].endswith("b"):
        continue
    f = notes[k % len(notes)] / 2
    k += 1
    i = int(l["start"] * SR)
    n = min(int(2.4 * SR), N - i)
    if n > 0:
        tt = np.arange(n) / SR
        pl[i:i + n] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / 0.55) * 0.12
bed = bedL + pl
bed = sosfilt(butter(2, 1800, btype="low", fs=SR, output="sos"), bed).astype(np.float32)
bed *= 0.07 / (np.sqrt(np.mean(bed ** 2)) + 1e-9)
bed *= (0.9 + 0.1 * np.sin(2 * np.pi * t / 13.0)).astype(np.float32)
# duck under the voice: fast attack, slow release
e = np.convolve(np.abs(voice), np.ones(1440) / 1440, mode="same")
r = np.exp(-1 / (0.45 * SR))
e = np.maximum(e, lfilter([1 - r], [1, -r], e)).astype(np.float32)
bed *= 1 - 0.55 * np.clip(e / 0.04, 0, 1)
stereo = np.stack([bed, np.roll(bed, 240)])  # a 5 ms offset for width
sf.write(os.path.join(OUT, "bed.wav"), stereo.T, SR)
mix = stereo + voice[None, :]
sf.write(os.path.join(OUT, "mix_preview.wav"), mix.T, SR)
print("bed + preview mix written; peak", float(np.abs(mix).max()))
