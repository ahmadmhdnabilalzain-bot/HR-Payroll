"""Designed sound for the launch film. No samples, no library, no model: numpy and scipy only.

  bed.wav   a low evolving pad (detuned additive saw layers, slow harmonic-roll-off movement), chord changes per act,
            a hole at the hero lock (S04), ducked under the voice by a sidechain-style envelope
  cues.wav  short UI sounds (tick, soft click, swish, thump, pluck notes on the module list, the rising lock tone)
  mix.wav   voice + bed + cues, pre-loudnorm (48 kHz stereo)

Reads src/timeline.json and $FILM_OUT/vo/vo_full.wav. Writes $FILM_OUT/audio/*.wav.
Timings mirror the frame logic of the scenes (see src/scenes and src/lib/cam2.ts).
"""
import json, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FILM = os.environ.get("FILM_OUT", "/tmp/claude-0/media/v2")
OUT = os.path.join(FILM, "audio")
os.makedirs(OUT, exist_ok=True)
SR = 48000
FPS = 30
rng = np.random.default_rng(11)

tl = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
S = {s["id"]: s for s in tl["scenes"]}
total = tl["total"] + 1.5
N = int(total * SR)
t_axis = np.arange(N) / SR


def sc(sid, fr=0):  # absolute seconds of a scene-relative frame
    return S[sid]["start"] + fr / FPS


def ln(sid, i):  # (start, dur) of a line, absolute seconds
    l = S[sid]["lines"][i]
    return l["start"], l["end"] - l["start"]


def wd(sid, i, k):  # absolute start of word k of line i
    l = S[sid]["lines"][i]
    return S[sid]["start"] + l["words"][min(k, len(l["words"]) - 1)]["s"]


# ---------------------------------------------------------------- voice
vo, sr = sf.read(os.path.join(FILM, "vo", "vo_full.wav"))
vo = resample_poly(vo, SR, sr).astype(np.float32)
vo_full = np.zeros(N, dtype=np.float32)
vo_full[: min(N, len(vo))] = vo[:N]
sp_ = vo_full[np.abs(vo_full) > 0.01]
vo_full *= 0.12 / (np.sqrt(np.mean(sp_ ** 2)) + 1e-9)

# ---------------------------------------------------------------- helpers
cues = np.zeros((2, N), dtype=np.float32)


def place(snd, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N:
        return
    n = min(len(snd), N - i)
    cues[0, i:i + n] += snd[:n] * gain * (1 - max(0, pan))
    cues[1, i:i + n] += snd[:n] * gain * (1 + min(0, pan))


def edec(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def tick(freq=1800, dur=0.07, amp=0.4):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) * edec(n, dur / 4) + 0.2 * np.sin(2 * np.pi * freq * 2.7 * t) * edec(n, dur / 7)
    s[:40] *= np.linspace(0, 1, 40)
    return (s * amp).astype(np.float32)


def click(dur=0.02, amp=0.3, lo=1800, hi=5200):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    y = sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x) * edec(n, dur / 3)
    return (y / (np.abs(y).max() + 1e-9) * amp).astype(np.float32)


def thump(f0=62, dur=0.7, amp=0.7):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.7 * np.exp(-t / 0.045))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * edec(n, dur / 4.5)
    s[:120] *= np.linspace(0, 1, 120)
    return (s * amp).astype(np.float32)


def swish(dur, lo, hi, shape="swell", amp=0.25, rise=False):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    y = sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x)
    u = np.linspace(0, 1, n)
    e = np.sin(np.pi * u) ** 2 if shape == "swell" else (u ** 2 * (1 - u ** 6) if shape == "rise" else np.exp(-5 * u))
    y = y * e
    return (y / (np.abs(y).max() + 1e-9) * amp).astype(np.float32)


def pluck(freq, dur=1.6, amp=0.22):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * freq * k * t) * edec(n, dur / (2.2 + 1.5 * k)) for k, a in [(1, 1), (2, 0.35), (3, 0.14), (4, 0.06)])
    s[:90] *= np.linspace(0, 1, 90)
    return (s * amp).astype(np.float32)


def bell(freq, dur=3.2, amp=0.2):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * freq * r * t) * edec(n, dur / (2 + 1.2 * i)) for i, (r, a) in enumerate([(1, 1), (2.0, 0.4), (2.76, 0.22), (4.07, 0.1)]))
    s[:60] *= np.linspace(0, 1, 60)
    return (s * amp).astype(np.float32)


def riser(dur, f0, f1, amp=0.2):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    f = f0 * (f1 / f0) ** (u ** 1.6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * (u ** 2) * (1 - u ** 12)
    return (s / (np.abs(s).max() + 1e-9) * amp).astype(np.float32)


def roll(t0, dur, n, f0=1400, f1=2400, amp=0.1):
    for k in range(n):
        u = k / max(1, n - 1)
        place(tick(f0 + (f1 - f0) * u, 0.04, amp * (0.55 + 0.45 * u)), t0 + dur * (1 - (1 - u) ** 1.8), 1, pan=-0.15 + 0.3 * u)


# ---------------------------------------------------------------- cues (mirrors the visual timing)
G = {k: S[k]["start"] for k in S}
OFF = lambda k: S[k]["start"] - S["S06"]["start"]

# S01: the ruler draws (one soft swish), the figure strokes start (a click per digit, quiet)
place(swish(2.0, 500, 2600, "rise", 0.07), sc("S01", 12))
for i in range(7):
    place(click(0.02, 0.05), sc("S01", 46 + i * 11), 1, pan=-0.25 + 0.08 * i)
place(tick(900, 0.1, 0.12), sc("S01", 66))
# S02
place(thump(58, 0.8, 0.35), ln("S02", 1)[0])
# S03: four sheets arrive, then the not-equal
for i in range(4):
    place(swish(0.35, 300, 1600, "swell", 0.1), ln("S03", i)[0] - 0.2, 1, pan=[-0.4, 0.4, -0.4, 0.4][i])
    place(thump(120, 0.25, 0.18), ln("S03", i)[0] + 0.12, 1, pan=[-0.4, 0.4, -0.4, 0.4][i])
place(thump(48, 1.0, 0.5), ln("S03", 4)[0] + 0.8)
# S04: rack focus, then the lock
tl_lock = ln("S04", 0)[0] + ln("S04", 0)[1] + 6 / FPS
place(swish(1.6, 80, 700, "swell", 0.12), sc("S04", 4))
place(riser(1.15, 260, 1180, 0.13), tl_lock - 1.15)
place(thump(46, 1.6, 0.8), tl_lock)
for k, f in enumerate([880.0, 1318.5, 1760.0]):
    place(bell(f, 3.4, 0.11 / (1 + k * 0.5)), tl_lock + 0.02 * k)
place(tick(1500, 0.05, 0.1), tl_lock + 0.8)
# S05: paper rises, then the name
place(swish(1.1, 120, 1800, "swell", 0.22), G["S05"] - 0.05)
place(thump(52, 1.0, 0.45), G["S05"] + 0.3)
place(bell(293.66, 4.0, 0.15), ln("S05", 0)[0])
place(bell(440.0, 3.4, 0.09), ln("S05", 0)[0] + 0.15)
place(tick(1400, 0.1, 0.16), ln("S05", 2)[0] + 0.05)
# S06 .. S08 (chain 2)
place(swish(1.0, 300, 3000, "swell", 0.2), G["S06"] + 0.05)       # the figure flies to its place
place(tick(2000, 0.1, 0.2), G["S06"] + 1.2)
place(swish(1.4, 200, 2000, "swell", 0.16), sc("S06", 0) + (S["S06"]["lines"][1]["rel"] + S["S06"]["lines"][1]["end"] - S["S06"]["lines"][1]["start"] - 1.4) )
place(tick(1800, 0.12, 0.22), sc("S06", S["S06"]["frames"] - 30 - 14))
place(swish(0.9, 250, 4500, "swell", 0.28), sc("S06", S["S06"]["frames"] - 10))        # whip to People
place(thump(70, 0.5, 0.35), sc("S07", 22))
place(tick(1100, 0.1, 0.2), ln("S07", 1)[0] + 0.28)
t2 = ln("S07", 2)[0]
place(tick(1300, 0.09, 0.18), t2 + 0.2)
place(tick(1500, 0.09, 0.18), t2 + ln("S07", 2)[1] * 0.62 + 0.2)
place(swish(1.0, 250, 4500, "swell", 0.28), sc("S07", S["S07"]["frames"] - 18))        # whip to Pay run
d2 = ln("S08", 2)[1]
roll(ln("S08", 2)[0] + d2 * 0.12, d2 * 0.74, 22, 1300, 2300, 0.09)
place(thump(98, 0.4, 0.4), ln("S08", 2)[0] + d2 * 0.86)
place(tick(1000, 0.18, 0.28), ln("S08", 3)[0] + 0.8)
place(thump(54, 1.0, 0.4), ln("S08", 4)[0])
place(swish(1.3, 150, 2400, "swell", 0.2), sc("S08", S["S08"]["frames"] - 8))           # dive into the spine
# S09 chain, then the iris to ink
for i, tt in enumerate([sc("S09", 16), sc("S09", 30), sc("S09", 42), wd("S09", 0, 7) - 0.2, wd("S09", 1, 0), wd("S09", 2, 13) - 0.2]):
    place(pluck([293.66, 329.63, 369.99, 440.0, 493.88, 587.33][i], 1.2, 0.12), tt, 1, pan=-0.4 + i * 0.16)
for i in range(3):
    place(tick(1200, 0.07, 0.12), ln("S09", 2)[0] + (22 + i * 14) / FPS)
place(thump(80, 0.6, 0.3), ln("S09", 3)[0])
place(swish(1.4, 90, 1400, "rise", 0.3), G["S10"] - 12 / FPS - 0.5)
place(thump(44, 1.2, 0.6), G["S10"] - 0.1)
# S10: eleven modules, a pentatonic walk
pent = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66]
for i in range(11):
    place(pluck(pent[i], 1.0, 0.13), ln("S10", i)[0] - 0.04, 1, pan=-0.5 + i * 0.1)
place(thump(48, 1.8, 0.6), ln("S10", 11)[0])
place(bell(146.83, 4.5, 0.16), ln("S10", 11)[0] + 0.1)
# S11
place(swish(0.8, 200, 3000, "swell", 0.2), G["S11"])
place(swish(1.0, 300, 2500, "swell", 0.15), ln("S11", 1)[0] - 0.7)
for i in range(12):
    place(tick(1400 + 40 * i, 0.06, 0.1), wd("S11", 1, 0) + i * 0.2)
place(thump(80, 0.7, 0.4), ln("S11", 2)[0])
# S12
place(swish(0.9, 200, 3000, "swell", 0.2), G["S12"])
d1_ = ln("S12", 1)[1]
for i in range(7):
    place(tick(1000 + 70 * i, 0.08, 0.13), ln("S12", 1)[0] + 0.5 + i * (d1_ * 0.62 / 7))
# S13
place(swish(0.9, 200, 3000, "swell", 0.2), G["S13"])
place(thump(66, 0.5, 0.3), ln("S13", 1)[0] + 0.1)
place(tick(1000, 0.18, 0.22), ln("S13", 1)[0] + 0.4)
place(tick(1300, 0.18, 0.22), ln("S13", 1)[0] + ln("S13", 1)[1] * 0.5 + 0.5)
for i in range(6):
    place(tick(800, 0.06, 0.09), ln("S13", 2)[0] + (4 + i * 9) / FPS)
tmp = ln("S13", 2)[0] + (ln("S13", 2)[1] * FPS - 54) / FPS
place(thump(52, 1.4, 0.8), tmp + 0.1)
place(swish(1.2, 70, 600, "decay", 0.25), tmp + 0.1)
# S14: the flip, the sweep
fl = ln("S14", 0)[0] + ln("S14", 0)[1] * 0.5
place(click(0.03, 0.4, 900, 4200), fl)
place(thump(130, 0.2, 0.3), fl + 0.02)
place(swish(0.85, 300, 6000, "swell", 0.24), fl + 0.06)
st, du = ln("S14", 1)
for k in range(3):
    place(tick(1100 + 150 * k, 0.09, 0.16), st + du * [0, 0.36, 0.68][k] + 0.04)
# S15
place(swish(0.9, 200, 3000, "swell", 0.2), G["S15"])
place(swish(1.0, 400, 5000, "swell", 0.2), ln("S15", 1)[0] - 0.1)
place(thump(75, 0.5, 0.3), ln("S15", 1)[0] + 0.3)
place(swish(0.7, 300, 3500, "swell", 0.15), ln("S15", 2)[0] - 0.3)
c2s = ln("S15", 2)[0]
for k in range(19):
    place(click(0.015, 0.08, 2500, 6000), c2s + (14 + k * 2.2) / FPS, 1, pan=0.1)
place(pluck(659.25, 1.2, 0.12), c2s + (14 + 19 * 2.2 + 4) / FPS)
# S16, S17
place(swish(1.0, 100, 2200, "swell", 0.2), G["S16"])
place(bell(293.66, 5.0, 0.16), ln("S16", 0)[0])
place(bell(440.0, 4.0, 0.1), ln("S16", 1)[0] + 0.05)
wl = S["S16"]["lines"][1]["words"][-1]["s"] + S["S16"]["start"]
place(bell(1174.66, 3.5, 0.1), wl)
place(thump(46, 1.5, 0.5), wl)
place(swish(1.2, 120, 2600, "swell", 0.2), G["S17"] - 0.05)
for k, (f, a) in enumerate([(146.83, 0.22), (220.0, 0.14), (293.66, 0.1), (369.99, 0.08)]):
    place(bell(f, 6.5, a), G["S17"] + 0.5 + k * 0.18)
# a quiet thump on every cut (the pulse that follows the picture)
for k in ["S02", "S03", "S11", "S12", "S13", "S14", "S15"]:
    place(thump(60, 0.45, 0.16), G[k] + 0.02)

# ---------------------------------------------------------------- bed
NOTES = {  # name -> frequency
    "D2": 73.42, "A2": 110.0, "D3": 146.83, "E3": 164.81, "A3": 220.0, "Cs4": 277.18, "D1": 36.71, "F2": 87.31, "C3": 130.81, "F3": 174.61,
    "G2": 98.0, "G3": 196.0, "D4": 293.66, "Fs3": 185.0,
}


def env_curve(pts):
    return np.interp(t_axis, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)


A = G["S05"]; B1 = G["S09"]; Bi = G["S10"]; C = G["S11"]; Cl = G["S16"]; E = G["S17"]
lock = tl_lock
# (note, gain curve points)
LAYERS = [
    ("D1", [(0, 0), (4, 0.3), (lock - 0.3, 0.35), (lock + 0.6, 0.0), (A - 0.5, 0.0), (A + 1.5, 0.35), (C, 0.35), (Cl - 0.5, 0.3), (E + 4, 0.0)]),
    ("D2", [(0, 0), (3, 0.4), (lock - 0.3, 0.45), (lock + 0.5, 0.0), (A - 0.4, 0.0), (A + 2, 0.55), (C - 1, 0.55), (C + 3, 0.0), (Cl, 0.0), (Cl + 2, 0.7), (E + 5, 0.0)]),
    ("A2", [(2, 0), (6, 0.45), (lock - 0.3, 0.5), (lock + 0.5, 0.0), (A, 0.0), (A + 3, 0.7), (C - 1, 0.7), (C + 3, 0.0), (Cl, 0.0), (Cl + 2, 0.6), (E + 5, 0.0)]),
    ("D3", [(S["S02"]["start"], 0), (S["S02"]["start"] + 4, 0.4), (lock - 0.3, 0.45), (lock + 0.5, 0.0), (A + 1, 0.0), (A + 4, 0.55), (C - 1, 0.55), (C + 3, 0.0), (Cl + 1, 0.0), (Cl + 3, 0.5), (E + 5, 0.0)]),
    ("E3", [(A + 3, 0), (A + 8, 0.4), (Bi - 1, 0.4), (Bi + 4, 0.0)]),
    ("Cs4", [(S["S06"]["start"] + 2, 0), (S["S06"]["start"] + 8, 0.3), (Bi - 1, 0.3), (Bi + 4, 0.0), (E + 0.6, 0.0), (E + 3, 0.25), (E + 6, 0.0)]),
    ("A3", [(Bi - 1, 0), (Bi + 3, 0.35), (C, 0.35), (C + 3, 0.0), (Cl + 1, 0), (Cl + 4, 0.3), (E + 5, 0.0)]),
    ("G2", [(C - 2, 0), (C + 3, 0.9), (G["S16"] - 1, 0.9), (G["S16"] + 2, 0.0)]),
    ("D3", [(C - 2, 0), (C + 4, 0.5), (G["S16"] - 1, 0.5), (G["S16"] + 2, 0.0)]),
    ("G3", [(C, 0), (C + 5, 0.35), (G["S16"] - 1, 0.35), (G["S16"] + 2, 0.0)]),
    ("Fs3", [(E + 1, 0), (E + 4, 0.22), (E + 7, 0.0)]),
]
bedL = np.zeros(N, dtype=np.float32); bedR = np.zeros(N, dtype=np.float32)
CTRL = 20
tc = np.arange(0, total + 1, 1 / CTRL)


def additive(freq, gain, det_cents, ph0, detune_pan):
    """Saw-like additive tone with slowly moving harmonic roll-off. Only computed where gain > 0."""
    idx = np.where(gain > 1e-3)[0]
    if len(idx) == 0:
        return None, 0
    i0, i1 = idx[0], idx[-1] + 1
    t = t_axis[i0:i1]
    f = freq * 2 ** (det_cents / 1200)
    cut = 3.2 + 1.8 * np.sin(2 * np.pi * tc / 29.0 + ph0)  # harmonics of roll-off, slow movement
    out = np.zeros(i1 - i0, dtype=np.float32)
    for k in range(1, 11):
        if f * k > 2200:
            break
        a_ctrl = (1.0 / k ** 1.15) / (1 + (k / cut) ** 3)
        a = np.interp(t_axis[i0:i1], tc, a_ctrl).astype(np.float32)
        out += a * np.sin(2 * np.pi * f * k * t + ph0 * k).astype(np.float32)
    return out * gain[i0:i1], i0


for name, pts in LAYERS:
    g = env_curve(pts)
    fr = NOTES[name]
    for det, pan, ph in [(-7, -1, 0.3), (0, 0, 1.7), (7, 1, 2.9)]:
        o, i0 = additive(fr, g, det, ph + sum(map(ord, name)) % 7, pan)
        if o is None:
            continue
        lw = 0.5 - 0.35 * pan; rw = 0.5 + 0.35 * pan
        bedL[i0:i0 + len(o)] += o * lw
        bedR[i0:i0 + len(o)] += o * rw
bed = np.stack([bedL, bedR]).astype(np.float32)
bed = sosfilt(butter(2, 1500, btype="low", fs=SR, output="sos"), bed, axis=1).astype(np.float32)
bed *= 0.055 / (np.sqrt(np.mean(bed ** 2)) + 1e-9)

# gentle breathing so it never sits still
bed *= (0.88 + 0.12 * np.sin(2 * np.pi * t_axis / 11.0))[None, :].astype(np.float32)

# duck under the voice: fast attack, slow release (sidechain-like envelope)
env = np.abs(vo_full)
r = np.exp(-1 / (0.38 * SR))
# vectorised smoothing: rectify, then two one-pole passes (attack approximated by short moving average)
k = int(0.03 * SR)
env_s = np.convolve(env, np.ones(k) / k, mode="same")
from scipy.signal import lfilter
rel = lfilter([1 - r], [1, -r], env_s)
e = np.maximum(env_s, rel).astype(np.float32)
duck = 1 - 0.58 * np.clip(e / 0.05, 0, 1)
bed *= duck[None, :]
# cues are ducked less
cues *= (1 - 0.22 * np.clip(e / 0.05, 0, 1))[None, :]

sf.write(os.path.join(OUT, "vo48.wav"), vo_full, SR)
sf.write(os.path.join(OUT, "bed.wav"), bed.T, SR)
sf.write(os.path.join(OUT, "cues.wav"), cues.T, SR)
mix = bed + cues * 0.8
mix[0] += vo_full; mix[1] += vo_full
print("peak", float(np.abs(mix).max()), "len", mix.shape[1] / SR)
sf.write(os.path.join(OUT, "mix.wav"), mix.T, SR)
