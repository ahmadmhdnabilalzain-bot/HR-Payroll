"""Original sound bed + UI cues, ducked under the voice. No samples, no music library.

Reads src/timeline.json and /tmp/claude-0/media/vo/vo_full.wav.
Writes /tmp/claude-0/media/audio/{vo48.wav,bed.wav,cues.wav,mix.wav} (48 kHz stereo, pre-loudnorm).
"""
import json, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = "/tmp/claude-0/media/audio"
os.makedirs(OUT, exist_ok=True)
SR = 48000
FPS = 30
rng = np.random.default_rng(7)

tl = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
S = {s["id"]: s for s in tl["scenes"]}
total = tl["total"] + 2.0
N = int(total * SR)

def line(sid, i):  # (start_sec abs, dur sec)
    l = S[sid]["lines"][i]
    return l["start"], l["end"] - l["start"]

def at(sid, frames):  # absolute seconds of a scene-relative frame
    return S[sid]["start"] + frames / FPS

def lstart(sid, i, add_frames=0):
    return line(sid, i)[0] + add_frames / FPS

# ---------- voice ----------
vo, sr = sf.read("/tmp/claude-0/media/vo/vo_full.wav")
vo = resample_poly(vo, SR, sr).astype(np.float32)
vo_full = np.zeros(N, dtype=np.float32)
vo_full[: min(N, len(vo))] = vo[:N]

sp = vo_full[np.abs(vo_full) > 0.01]
vo_full *= 0.12 / (np.sqrt(np.mean(sp ** 2)) + 1e-9)

# ---------- helpers ----------
def place(buf, snd, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= buf.shape[1]:
        return
    n = min(len(snd), buf.shape[1] - i)
    l = gain * (1 - max(0, pan)); r = gain * (1 + min(0, pan))
    buf[0, i:i + n] += snd[:n] * l
    buf[1, i:i + n] += snd[:n] * r

def env_exp(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))

def tick(freq=1800, dur=0.09, amp=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) * env_exp(n, dur / 4)
    s += 0.25 * np.sin(2 * np.pi * freq * 2.01 * t) * env_exp(n, dur / 6)
    s[:48] *= np.linspace(0, 1, 48)
    return (s * amp).astype(np.float32)

def thunk(f0=95, dur=0.5, amp=0.9):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.6 * np.exp(-t / 0.05))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * env_exp(n, dur / 4) + 0.2 * np.sin(2 * ph) * env_exp(n, dur / 8)
    s[:96] *= np.linspace(0, 1, 96)
    return (s * amp).astype(np.float32)

def noise_band(dur, lo, hi, shape="swell", amp=0.3):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    sos = butter(2, [lo, hi], btype="band", fs=SR, output="sos")
    y = sosfilt(sos, x)
    t = np.linspace(0, 1, n)
    if shape == "swell":
        e = np.sin(np.pi * t) ** 2
    elif shape == "rise":
        e = t ** 2 * (1 - t ** 8)
    else:
        e = np.exp(-6 * t)
    y = y * e
    return (y / (np.max(np.abs(y)) + 1e-9) * amp).astype(np.float32)

def chime(freq, dur=2.5, amp=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * freq * k * t) * env_exp(n, dur / (3 + 2 * k)) for k, a in [(1, 1), (2, 0.35), (3, 0.12)])
    s[:200] *= np.linspace(0, 1, 200)
    return (s * amp).astype(np.float32)

# ---------- cues ----------
cues = np.zeros((2, N), dtype=np.float32)

def roll_ticks(t0, dur, n, f0=1500, f1=2600, amp=0.16):
    for k in range(n):
        u = k / max(1, n - 1)
        tt = t0 + dur * (1 - (1 - u) ** 1.8)
        place(cues, tick(f0 + (f1 - f0) * u, 0.05, amp * (0.6 + 0.4 * u)), tt, 1, pan=(-0.2 + 0.4 * u))

# S01
place(cues, noise_band(2.6, 600, 3200, "rise", 0.12), at("S01", 14))
place(cues, tick(900, 0.12, 0.25), at("S01", 56))
# S02
place(cues, thunk(70, 0.7, 0.5), lstart("S02", 1, 2))
# S03
for i in range(4):
    place(cues, tick(700 + i * 90, 0.12, 0.22), lstart("S03", i, 2), 1, pan=[-0.4, 0.4, -0.4, 0.4][i])
place(cues, noise_band(2.4, 120, 900, "swell", 0.18), lstart("S03", 4, 8))
# S04
place(cues, thunk(60, 1.2, 0.35), at("S04", 6))
# S05
place(cues, chime(293.66, 4.0, 0.22), lstart("S05", 0, 0))
place(cues, chime(440.0, 3.0, 0.12), lstart("S05", 0, 6))
place(cues, tick(1400, 0.1, 0.2), lstart("S05", 2, 2))
# S06 roll (frames 8 .. 8+start(1)+0.12*d1)
d1f = int(round(line("S06", 1)[1] * FPS)); s1 = int(round(S["S06"]["lines"][1]["rel"] * FPS))
roll_ticks(at("S06", 8), (s1 + d1f * 0.12 - 0) / FPS, 22)
place(cues, thunk(110, 0.35, 0.4), at("S06", 8 + s1 + int(d1f * 0.12)))
place(cues, tick(2200, 0.15, 0.3), lstart("S06", 2, int(round(line("S06", 2)[1] * FPS)) - 14))
# S07
place(cues, tick(1100, 0.1, 0.3), lstart("S07", 1, 8))
t2 = lstart("S07", 2)
place(cues, tick(1300, 0.09, 0.25), t2 + 0.2)
place(cues, tick(1500, 0.09, 0.25), t2 + line("S07", 2)[1] * 0.62 + 0.2)
# S08
d2 = line("S08", 2)[1]
roll_ticks(lstart("S08", 2) + d2 * 0.12, d2 * 0.74, 26, 1300, 2300, 0.14)
place(cues, thunk(100, 0.4, 0.4), lstart("S08", 2) + d2 * 0.86)
place(cues, tick(1000, 0.2, 0.35), lstart("S08", 3, 24))
# S09
d0 = line("S09", 0)[1]; d1 = line("S09", 1)[1]; d2_ = line("S09", 2)[1]
c0 = lstart("S09", 0); c1 = lstart("S09", 1); c2 = lstart("S09", 2)
node_t = [c0 - 8 / FPS, c0 + 10 / FPS, c0 + 26 / FPS, c0 + d0 * 0.55, c1 + d1 * 0.35, c2 + d2_ * 0.72]
for i, tt in enumerate(node_t):
    place(cues, tick(520 + i * 85, 0.18, 0.3), tt + 0.1, 1, pan=-0.5 + i * 0.2)
for i in range(3):
    place(cues, tick(1200, 0.08, 0.2), c2 + (18 + i * 14) / FPS + 0.08)
place(cues, thunk(90, 0.5, 0.35), lstart("S09", 3))
# S10: items by length weight
items = [["People.", "Time and attendance.", "Leave.", "Payroll."], ["Settlements.", "Expenses.", "Ledger.", "Reports."], ["Hiring.", "Documents.", "Governance."]]
for li, its in enumerate(items):
    st, du = line("S10", li)
    w = np.array([len(x) + 3 for x in its], dtype=float); acc = 0
    for k, x in enumerate(its):
        place(cues, tick(900 + 60 * (li * 4 + k), 0.09, 0.22), st + du * acc / w.sum() + 0.03)
        acc += w[k]
place(cues, thunk(75, 0.8, 0.45), lstart("S10", 3))
# S11
place(cues, noise_band(0.8, 300, 2500, "swell", 0.2), lstart("S11", 1, -4))
for i in range(12):
    place(cues, tick(1500 + 40 * i, 0.07, 0.15), lstart("S11", 1, 14 + i * 7))
place(cues, thunk(80, 0.6, 0.4), lstart("S11", 2))
# S12
d1_ = line("S12", 1)[1]
for i in range(7):
    place(cues, tick(1000 + 70 * i, 0.09, 0.2), lstart("S12", 1) + i * (d1_ * 0.5 / 7) + 0.05)
# S13
place(cues, tick(1000, 0.2, 0.35), lstart("S13", 1, 14))
place(cues, tick(1300, 0.2, 0.35), lstart("S13", 1) + line("S13", 1)[1] * 0.5 + 0.5)
for i in range(6):
    place(cues, tick(800, 0.06, 0.12), lstart("S13", 2, 4 + i * 9))
tmp = lstart("S13", 2) + (line("S13", 2)[1] * FPS - 54) / FPS
place(cues, thunk(55, 1.2, 0.8), tmp + 0.1)
place(cues, noise_band(1.2, 80, 700, "decay", 0.25), tmp + 0.1)
# S14
fl = lstart("S14", 0) + line("S14", 0)[1] * 0.5
place(cues, tick(700, 0.12, 0.5), fl)
place(cues, thunk(130, 0.25, 0.4), fl + 0.02)
st, du = line("S14", 1)
for k in range(3):
    place(cues, tick(1100 + 150 * k, 0.1, 0.22), st + du * k / 3 + 0.05)
# S15
place(cues, tick(950, 0.2, 0.25), lstart("S15", 0))
place(cues, noise_band(0.9, 400, 4000, "swell", 0.16), lstart("S15", 1, -6))
c2s = lstart("S15", 2)
for k in range(19):
    place(cues, tick(2400 + (k % 3) * 120, 0.03, 0.12), c2s + (12 + k * 2.2) / FPS, 1, pan=0.1)
place(cues, tick(1200, 0.2, 0.3), c2s + (12 + 19 * 2.2 + 3) / FPS)
# S16
place(cues, chime(293.66, 5.0, 0.2), lstart("S16", 0))
place(cues, chime(440.0, 4.0, 0.12), lstart("S16", 1, 4))
place(cues, chime(587.33, 4.5, 0.1), lstart("S16", 1) + line("S16", 1)[1] * 0.42)
# S17
place(cues, chime(146.83, 6.0, 0.25), at("S17", 12))
place(cues, chime(220.0, 6.0, 0.14), at("S17", 18))

# ---------- bed ----------
t = np.arange(N) / SR
def pad(freqs, amps, det=0.15):
    L = np.zeros(N); R = np.zeros(N)
    for f, a in zip(freqs, amps):
        for h, ha in [(1, 1.0), (2, 0.28), (3, 0.1)]:
            ph = rng.uniform(0, 2 * np.pi)
            L += a * ha * np.sin(2 * np.pi * (f * h - det) * t + ph)
            R += a * ha * np.sin(2 * np.pi * (f * h + det) * t + ph + 0.7)
    return L, R

lowL, lowR = pad([73.42, 110.0, 146.83], [1.0, 0.6, 0.5])
hiL, hiR = pad([174.61, 220.0, 329.63, 440.0], [0.35, 0.3, 0.14, 0.08], 0.22)
lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.06 * t)

def curve(pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return np.interp(t, xs, ys)

low_g = curve([(0, 0), (3.5, 0.55), (S["S04"]["start"], 0.55), (S["S04"]["start"] + 3, 0.12), (S["S05"]["start"] - 0.2, 0.12),
               (S["S05"]["start"] + 1.2, 0.8), (S["S10"]["start"], 0.8), (S["S11"]["start"], 0.6), (S["S16"]["start"], 0.7),
               (S["S17"]["start"], 0.7), (S["S17"]["start"] + 5.0, 0.0), (total, 0.0)])
hi_g = curve([(0, 0), (S["S05"]["start"] + 0.5, 0), (S["S06"]["start"] + 3, 0.5), (S["S10"]["start"], 0.55), (S["S11"]["start"], 0.35),
              (S["S16"]["start"], 0.5), (S["S17"]["start"], 0.45), (S["S17"]["start"] + 5.0, 0), (total, 0)])
bedL = (lowL * low_g + hiL * hi_g) * lfo
bedR = (lowR * low_g + hiR * hi_g) * lfo
bed = np.stack([bedL, bedR]).astype(np.float32)
sos = butter(2, 1600, btype="low", fs=SR, output="sos")
bed = sosfilt(sos, bed, axis=1).astype(np.float32)
bed *= 0.06 / (np.sqrt(np.mean(bed ** 2)) + 1e-9)   # about -24 dBFS rms before ducking

# duck under voice
env = np.abs(vo_full)
k = int(0.12 * SR)
env = np.convolve(env, np.ones(k) / k, mode="same")
env = np.convolve(env, np.ones(int(0.35 * SR)) / int(0.35 * SR), mode="same")
duck = 1 - 0.62 * np.clip(env / 0.05, 0, 1)
bed *= duck.astype(np.float32)

sf.write(f"{OUT}/vo48.wav", vo_full, SR)
sf.write(f"{OUT}/bed.wav", bed.T, SR)
sf.write(f"{OUT}/cues.wav", cues.T, SR)
mix = bed + cues * 0.55
mix[0] += vo_full; mix[1] += vo_full
print("peak", float(np.abs(mix).max()), "len", mix.shape[1] / SR)
sf.write(f"{OUT}/mix.wav", mix.T, SR)
