"""Sound for the logo reveal, timed to the frames (30 fps).   python3 -I logo/sound.py   -> kit/public/main/sting.wav, bug.wav
Sting 5.0 s: rise 0.8-2.0 (air and a reversed tone), impact at 2.0 (frame 60), the three-note mark D A F# at
2.0 / 2.45 / 2.9, a low resolve to the end. Bug 1.5 s: impact at 0.3 and the first note."""
import numpy as np, soundfile as sf, os
SR = 48000; TAU = 2 * np.pi; rng = np.random.default_rng(7)
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
def bell(m, dur=3.0, vel=1.0):
    f = mf(m); t = np.arange(int(dur * SR)) / SR; o = np.zeros_like(t)
    for r, a, tau in [(1, 1, 1.4), (2.0, 0.4, 0.8), (2.76, 0.18, 0.45), (4.07, 0.08, 0.25)]: o += a * np.exp(-t / tau) * np.sin(TAU * f * r * t)
    n = int(0.009 * SR); o[:n] *= np.linspace(0, 1, n) ** 2; return o * vel * 0.16
def lp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))
def hp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (f / fc) ** 2 / (1 + (f / fc) ** 2), len(x))
def build(total, hit, notes, rise0):
    n = int(total * SR); L = np.zeros(n); R = np.zeros(n)
    def add(t0, x, pan=0.0, g=1.0):
        i = int(t0 * SR); x = x[: max(0, n - i)]; L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
    d = hit - rise0; m = int(d * SR); env = np.linspace(0, 1, m) ** 2.2                       # rise: air swelling into the hit
    air = hp(lp(rng.standard_normal(m), 5000), 500) * env * 0.05; air[:2400] *= np.linspace(0, 1, 2400)
    add(rise0, air, 0.3); add(rise0, np.roll(air, 900), -0.3)
    tone = bell(62, d, 0.7)[::-1] * np.linspace(0, 1, m) ** 1.5 * 0.5; add(rise0, tone)       # reversed tone
    t = np.arange(int(1.2 * SR)) / SR                                                        # impact: low thump and a soft click
    th = np.sin(TAU * (48 + 30 * np.exp(-t / 0.05)) * t) * np.exp(-t / 0.28) * 0.5; th[:240] *= np.linspace(0, 1, 240); th[-4800:] *= np.linspace(1, 0, 4800); add(hit, th)
    c = lp(rng.standard_normal(int(0.05 * SR)), 3000) * np.exp(-np.arange(int(0.05 * SR)) / (0.008 * SR)) * 0.25; add(hit, c)
    for k, (dt, mnote) in enumerate(notes): add(hit + dt, bell(mnote, 3.2, 1.0 - 0.1 * k), pan=(k - 1) * 0.25)
    tt = np.arange(int((total - hit) * SR)) / SR                                             # resolve: a low D under the mark
    pad = sum(np.sin(TAU * mf(mm) * tt) * a for mm, a in [(38, 0.5), (50, 0.35), (57, 0.18)]) * np.minimum(1, tt / 0.6) * np.exp(-tt / 2.2) * 0.12
    add(hit, lp(pad, 900))
    fo = int(0.5 * SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)
    x = np.stack([L, R], 1); return x / max(1e-9, np.abs(x).max()) * 0.7
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kit", "public", "main")
sf.write(os.path.join(out, "sting.wav"), build(5.0, 2.0, [(0.0, 62), (0.45, 69), (0.9, 78)], 0.1), SR)
sf.write(os.path.join(out, "bug.wav"), build(1.5, 0.3, [(0.0, 62)], 0.0), SR)
print("sting.wav 5.0 s, bug.wav 1.5 s")
