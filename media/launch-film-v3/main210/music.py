#!/usr/bin/env python3
"""Music stem and sound-effects stem for the 3:07 main film (main210).

Pure synthesis (numpy only), deterministic. Writes:
  /tmp/claude-0/media/main210/audio/music.wav
  /tmp/claude-0/media/main210/audio/sfx.wav
48 kHz, stereo, 24 bit, exactly 187.0 s.

100 BPM (beat 0.6 s). Beat grid anchored so 49.0 s (wordmark) and 106.0 s
(the gap closes) fall on beats; bars anchored so 106.0 s is a downbeat.
Run: nice -n 10 python3 music.py
"""
import os
import numpy as np
import soundfile as sf
import pyloudnorm as pyln

SR = 48000
DUR = 187.0
N = int(DUR * SR)
BEAT = 0.6
BAR = 4 * BEAT
OUT = os.environ.get("MUSIC_OUT", "/tmp/claude-0/media/main210/audio")
WET = float(os.environ.get("MUSIC_WET", "0.8"))      # share of the reverb in the music; 0.15 for the dry bed used under a voice
rng = np.random.default_rng(210)
TAU = 2 * np.pi


def mf(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def ramp(n, up=True):
    r = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / max(n, 1))
    return r if up else r[::-1]


def edges(sig, a, r):
    """Raised-cosine attack/release (seconds) on a mono or stereo signal."""
    n = sig.shape[0]
    e = np.ones(n)
    na, nr = min(int(a * SR), n), min(int(r * SR), n)
    if na:
        e[:na] = ramp(na)
    if nr:
        e[n - nr:] *= ramp(nr, False)
    return sig * (e if sig.ndim == 1 else e[:, None])


def fshape(x, fn):
    """Zero-phase FFT filter; fn maps frequency array -> gain."""
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(x.shape[0], 1 / SR)
    g = fn(f)
    return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), x.shape[0], axis=0)


def band(lo, hi, order=2):
    def fn(f):
        g = np.ones_like(f)
        if lo:
            g *= (f / lo) ** order / np.sqrt(1 + (f / lo) ** (2 * order))
        if hi:
            g /= np.sqrt(1 + (f / hi) ** (2 * order))
        return g
    return fn


class Bus:
    def __init__(self):
        self.dry = np.zeros((N, 2))
        self.send = np.zeros((N, 2))

    def add(self, t, sig, pan=0.0, gain=1.0, send=0.0):
        i = int(round(t * SR))
        if i >= N or i < 0:
            return
        if sig.ndim == 1:
            a = (pan + 1) * np.pi / 4
            sig = sig[:, None] * np.array([np.cos(a), np.sin(a)]) * np.sqrt(2)
        sig = sig[: N - i] * gain
        k = min(len(sig) // 4, int(0.006 * SR))                       # every sound enters and leaves over 6 ms: no sample step
        if k > 2:
            r = (0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k))
            sig[:k] *= r[:, None] if sig.ndim == 2 else r; sig[-k:] *= r[::-1, None] if sig.ndim == 2 else r[::-1]
        self.dry[i:i + len(sig)] += sig
        if send:
            self.send[i:i + len(sig)] += sig * send


# ---------------------------------------------------------------- voices
def piano(m, vel=1.0, dur=3.2):
    """Felt-piano-like struck tone: few partials, soft attack, exp decay, slight detune."""
    f = mf(m)
    t = np.arange(int(dur * SR)) / SR
    amps = np.array([1.0, 0.5, 0.22, 0.10, 0.045, 0.02])
    amps[1:] *= 0.55 + 0.45 * vel          # softer strike = darker
    tau0 = 1.15 * (261.6 / f) ** 0.4
    out = np.zeros_like(t)
    for k, a in enumerate(amps, 1):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 6000:
            break
        e = a * np.exp(-t / (tau0 / k ** 0.7))
        out += e * (np.sin(TAU * fk * 2 ** (1.5 / 1200) * t)
                    + np.sin(TAU * fk * 2 ** (-1.5 / 1200) * t + 0.7 * k)) * 0.5
    na = int(0.009 * SR)
    out[:na] *= ramp(na)
    thump = fshape(rng.standard_normal(int(0.03 * SR)), band(80, 500))
    thump *= np.exp(-np.arange(len(thump)) / (0.006 * SR))
    out[:len(thump)] += 0.25 * thump / (np.abs(thump).max() + 1e-9)
    return edges(out, 0, 0.08) * vel * 0.11


def pluck(m, bright=0.5, dur=0.55):
    f = mf(m)
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for k, a in enumerate([1.0, 0.45 * bright, 0.25 * bright, 0.12 * bright, 0.06 * bright], 1):
        out += a * np.exp(-t / (0.15 / k ** 0.6)) * np.sin(TAU * f * k * t)
    na = int(0.004 * SR)
    out[:na] *= ramp(na)
    return edges(out, 0, 0.05) * 0.10


def bell(m, dur=3.5, vel=1.0):
    f = mf(m)
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for r, a, tau in [(1, 1, 1.3), (2.0, 0.45, 0.8), (2.76, 0.22, 0.45), (4.07, 0.1, 0.25)]:
        if f * r < 9000:
            out += a * np.exp(-t / tau) * np.sin(TAU * f * r * t)
    na = int(0.006 * SR)
    out[:na] *= ramp(na)
    return edges(out, 0, 0.3) * vel * 0.075


def pad(notes, dur, fc, a=0.9, r=0.9, bass=None):
    """String-like pad: stacked detuned saws (additive, band-limited) with a low-pass tilt at fc."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for m in notes:
        f0 = mf(m)
        for cents, pan in [(-8, -0.7), (0, 0.0), (8, 0.7)]:
            f = f0 * 2 ** (cents / 1200)
            v = np.zeros(n)
            for k in range(1, max(1, min(12, int(4 * fc / f))) + 1):
                v += np.sin(TAU * f * k * t + rng.uniform(0, TAU)) / (k * (1 + (k * f / fc) ** 2))
            ang = (pan + 1) * np.pi / 4
            out[:, 0] += v * np.cos(ang)
            out[:, 1] += v * np.sin(ang)
    out /= len(notes) * 1.5
    if bass is not None:
        fb = mf(bass)
        b = np.sin(TAU * fb * t) + 0.25 * np.sin(TAU * 2 * fb * t)
        out += 0.2 * b[:, None]
    return edges(out, a, r) * 0.12


def drop(f0, f1, dur, tau, sweep=0.25):
    """Sine with exponential pitch drop f0 -> f1 and exponential decay."""
    t = np.arange(int(dur * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t / sweep)
    ph = TAU * np.cumsum(f) / SR
    out = np.sin(ph) * np.exp(-t / tau)
    na = int(0.005 * SR)
    out[:na] *= ramp(na)
    return edges(out, 0, min(0.1, dur / 4))


def noise_burst(dur, lo, hi, tau):
    x = fshape(rng.standard_normal(int(dur * SR)), band(lo, hi))
    x /= np.abs(x).max() + 1e-9
    x *= np.exp(-np.arange(len(x)) / (tau * SR))
    return edges(x, 0.001, dur / 3)


CH = {  # name: (bass, pad notes, pluck pattern)
    "Dm": (38, [50, 53, 57, 64], [50, 57, 62, 57]),
    "Bb": (34, [50, 53, 57, 62], [46, 53, 58, 53]),
    "F": (41, [48, 53, 57, 60], [53, 60, 57, 60]),
    "C": (36, [48, 52, 55, 62], [48, 55, 60, 55]),
    "Gm": (43, [50, 55, 58, 62], [55, 62, 58, 62]),
    "As": (45, [52, 57, 62, 64], [57, 64, 62, 64]),
    "D": (38, [50, 54, 57, 62, 66], [50, 57, 62, 66]),
}


# ---------------------------------------------------------------- music
def build_music():
    b = Bus()
    G0 = 0.4  # beat grid offset: 49.0 = 0.4 + 81 beats

    # 1. opening: low held note D1/D2, sine + triangle partials with slow movement
    n = int(38 * SR)
    t = np.arange(n) / SR
    lfo = 0.5 + 0.5 * np.sin(TAU * 0.06 * t - 1.2)
    dr = np.zeros((n, 2))
    for ch, det in enumerate([1.0, 1.0009]):
        f2 = mf(38) * det
        x = 0.55 * np.sin(TAU * mf(26) * t) + 0.5 * np.sin(TAU * f2 * t)
        for k, s in [(3, -1), (5, 1), (7, -1)]:
            x += s * (3.0 * lfo if k > 3 else 1.5 + 1.5 * lfo) / k ** 2 * np.sin(TAU * f2 * k * t)
        dr[:, ch] = x
    b.add(0, edges(dr, 3.0, 5.0), gain=0.024, send=0.1)

    # sparse felt-piano figure that does not resolve (ends on the 2nd / hangs)
    phrases = [
        [(0, 62, .8), (1.5, 69, .7), (3, 65, .65), (5, 64, .6)],
        [(0, 62, .75), (1.5, 70, .65), (3, 69, .6), (5, 64, .55)],
        [(0, 62, .8), (1.5, 69, .7), (3, 67, .65), (5, 64, .6)],
        [(0, 57, .7), (1.5, 65, .65), (3, 64, .6), (5.5, 61, .5)],
    ]
    for i in range(7):
        t0 = G0 + i * 8 * BEAT
        for bt, m, v in phrases[i % 4]:
            b.add(t0 + bt * BEAT, piano(m, v), pan=(m - 64) / 14, send=0.35)
        b.add(t0, piano(50, 0.45), pan=-0.2, send=0.3)
    # 2. the question: figure breaks off and thins out
    for tt, m, v in [(34.0, 62, .6), (34.9, 69, .5), (35.8, 65, .35), (37.0, 64, .22)]:
        b.add(tt, piano(m, v), pan=(m - 64) / 14, send=0.4)

    # 3. reveal 41 -> 49: slow swell, dark layer then bright layer, then impact + D major
    sw = [38, 45, 50, 52, 57]
    L = int(8.8 * SR)
    x = (np.arange(L) / SR) / 8.0
    dark = pad(sw, 8.8, 380, a=0.05, r=0.8, bass=26) * (np.clip(x, 0, 1) ** 1.6)[:, None]
    brt = pad(sw + [62, 64], 8.8, 1700, a=0.05, r=0.8) * (np.clip(x, 0, 1) ** 3.2)[:, None]
    b.add(41.0, dark, gain=1.3, send=0.25)
    b.add(41.0, brt, gain=1.5, send=0.3)
    imp = drop(62, 36, 2.2, 0.55) + 0.25 * np.pad(noise_burst(0.3, 30, 220, 0.07), (0, int(1.9 * SR)))
    b.add(49.0, imp, gain=0.20, send=0.12)
    b.add(48.6, pad(CH["D"][1], 7.4, 1100, a=0.5, r=3.5, bass=38), gain=1.25, send=0.3)
    # three-note mark D A F#
    for i, m in enumerate([74, 81, 90]):
        b.add(49.12 + 0.19 * i, bell(m, 2.6, 1.0 - 0.12 * i), pan=[-0.3, 0.3, 0.0][i], send=0.55)

    # pads: bars anchored at 55.6 so that 106.0 is a downbeat
    def bars(t0, names, fc0, fc1, gain, fuller=False):
        for i, nm in enumerate(names):
            bass, notes, _ = CH[nm]
            fc = fc0 + (fc1 - fc0) * i / max(len(names) - 1, 1)
            nn = notes + ([notes[1] + 12] if fuller else [])
            b.add(t0 + i * BAR - 0.45, pad(nn, BAR + 0.9, fc, bass=bass), gain=gain, send=0.25)

    s4 = ["Dm", "Bb", "F", "C"] * 3 + ["Dm", "Bb"]
    s5 = ["Dm", "Dm", "Bb", "Bb", "Gm", "Gm", "As"]
    s8 = ["Dm", "Bb", "F", "C"] * 3 + ["Bb", "C"]
    bars(55.6, s4, 550, 650, 0.8)
    bars(89.2, s5, 550, 1900, 1.0)
    b.add(105.55, pad(CH["Dm"][1], 4.2, 900, a=0.9, r=3.0, bass=38), gain=1.0, send=0.3)
    # 6. answer / sign-off: long, sparse chords; space 120-124; warm F at 126
    b.add(108.0, pad(CH["Dm"][1], 5.8, 500, a=1.2, r=1.2, bass=38), gain=0.7, send=0.25)
    b.add(112.8, pad(CH["Bb"][1], 5.8, 500, a=1.2, r=1.2, bass=34), gain=0.7, send=0.25)
    b.add(117.6, pad(CH["Gm"][1], 3.4, 450, a=1.2, r=2.0, bass=43), gain=0.55, send=0.25)
    b.add(119.8, pad([41, 48, 53, 57], 7.0, 700, a=1.6, r=1.6, bass=29), gain=0.7, send=0.3)
    b.add(125.7, pad([41, 48, 53, 57, 60, 67], 5.9, 1000, a=0.7, r=1.4, bass=29), gain=1.15, send=0.3)
    b.add(130.6, pad(CH["C"][1], 4.4, 600, a=1.2, r=2.2, bass=36), gain=0.75, send=0.25)
    # 8. fuller strings
    b.add(140.9, pad(CH["Dm"][1], 1.55, 700, a=0.9, r=0.9, bass=38), gain=0.8, send=0.25)
    bars(142.0, s8, 850, 1100, 1.0, fuller=True)
    # 9. resolution: D major
    b.add(175.15, pad(CH["D"][1] + [69], 9.6, 1200, a=0.9, r=4.5, bass=38), gain=0.8, send=0.35)

    # pulse
    def chord_at(t):
        if t < 55.6:
            return "Dm"
        if t < 89.2 - 1e-6:
            return s4[int((t - 55.6 + 1e-6) // BAR)]
        if t < 106.0 - 1e-6:
            return s5[int((t - 89.2 + 1e-6) // BAR)]
        if t < 142.0 - 1e-6:
            return "Dm"
        if t < 175.6 - 1e-6:
            return s8[int((t - 142.0 + 1e-6) // BAR)]
        return "D"

    def pulse(t0, t1, step, vel, bright, off_vel=0.0):
        k = 0
        t = t0
        while t < t1 - 1e-6:
            x = (t - t0) / max(t1 - t0, 1e-6)
            pat = CH[chord_at(t)][2]
            v, br = vel(x), bright(x)
            if step == BEAT:
                b.add(t, pluck(pat[k % 4], br), pan=-0.25 if k % 2 else 0.25, gain=v, send=0.2)
                if off_vel:
                    b.add(t + BEAT / 2, pluck(pat[(k + 1) % 4] + 12, br * 0.7), pan=0.4 if k % 2 else -0.4,
                          gain=v * off_vel, send=0.25)
            else:
                acc = 1.0 if k % 2 == 0 else 0.6
                m = pat[(k // 2) % 4] if k % 2 == 0 else pat[(k // 2 + 1) % 4] + 12
                b.add(t, pluck(m, br), pan=[-0.3, 0.35, 0.3, -0.35][k % 4], gain=v * acc, send=0.2)
            t += step
            k += 1

    pulse(55.0, 89.2, BEAT, lambda x: 0.9 * min(1, 0.3 + x * 8), lambda x: 0.45)
    pulse(89.2, 106.0, BEAT / 2, lambda x: 0.85 + 0.45 * x, lambda x: 0.4 + 1.1 * x)
    pulse(141.4, 175.6, BEAT, lambda x: 0.95 * min(1, 0.3 + x * 8), lambda x: 0.6, off_vel=0.5)
    pulse(175.6, 179.5, BEAT, lambda x: 0.9 * (1 - x) ** 1.5, lambda x: 0.5, off_vel=0.4)

    # 5. restrained kick-like thump on beats, then the impact at 106.0
    kt = np.arange(91.6, 105.9, BEAT)
    for i, t in enumerate(kt):
        b.add(t, drop(88, 44, 0.32, 0.09, 0.05), gain=0.05 + 0.06 * i / len(kt))
    imp2 = drop(64, 36, 2.4, 0.6) + 0.25 * np.pad(noise_burst(0.3, 30, 220, 0.07), (0, int(2.1 * SR)))
    b.add(106.0, imp2, gain=0.22, send=0.12)

    # piano in the steady sections (4-bar phrase), calmer
    ph4 = [(0, 69, .6), (2, 65, .5), (5, 62, .5), (8, 69, .55), (10, 72, .5), (13, 67, .5)]
    for t0, cycles in [(55.6, 3.5), (142.0, 3.0)]:
        for c in range(int(np.ceil(cycles))):
            for bt, m, v in ph4:
                if c + bt / 16 < cycles:
                    b.add(t0 + c * 16 * BEAT + bt * BEAT, piano(m, v), pan=(m - 66) / 14, send=0.35)
    # 6. sparse and confident, nothing 119.5 - 125.9
    for tt, ms, v in [(109.6, [62, 69], .6), (113.2, [65], .55), (116.8, [69], .5), (118.0, [74], .45),
                      (126.0, [65, 72], .65), (128.4, [69], .5), (130.8, [67], .5)]:
        for m in ms:
            b.add(tt, piano(m, v), pan=(m - 66) / 14, send=0.35)
    # 7. phone in hand: almost dry, piano only
    for tt, m, v in [(135.4, 62, .6), (136.3, 69, .5), (137.2, 65, .45), (138.4, 64, .45), (139.6, 62, .4),
                     (140.2, 69, .4)]:
        b.add(tt, piano(m, v), pan=(m - 65) / 16, send=0.08)
    # 9. the opening figure finally resolves to the major
    for tt, m, v in [(175.6, 62, .75), (175.6, 50, .5), (176.5, 69, .65), (177.4, 66, .65), (178.6, 74, .6),
                     (178.6, 54, .4)]:
        b.add(tt, piano(m, v, 4.5), pan=(m - 64) / 16, send=0.45)
    # brand mark again, slightly fuller
    for i, m in enumerate([74, 81, 90]):
        tt = 179.5 + 0.19 * i
        b.add(tt, bell(m, 4.5, 1.1 - 0.1 * i), pan=[-0.3, 0.3, 0.0][i], send=0.7)
        b.add(tt, bell(m - 12, 4.5, 0.5), pan=[0.3, -0.3, 0.0][i], send=0.6)
    b.add(179.5, drop(74, 73.4, 3.5, 1.2), gain=0.05, send=0.2)

    # reverb: FFT convolution with exponentially decaying, low-passed stereo noise
    nir = int(3.2 * SR)
    ti = np.arange(nir) / SR
    ir = rng.standard_normal((nir, 2)) * np.exp(-6.9 * ti / 2.4)[:, None]
    ir = fshape(ir, band(150, 3500, 1))
    ir[: int(0.004 * SR)] *= ramp(int(0.004 * SR))[:, None]
    ir = edges(ir, 0, 0.3)
    ir /= np.sqrt((ir ** 2).sum(axis=0))
    pre = int(0.022 * SR)
    nfft = 1 << 24
    wet = np.zeros((N, 2))
    for ch in range(2):
        y = np.fft.irfft(np.fft.rfft(b.send[:, ch], nfft) * np.fft.rfft(ir[:, ch], nfft), nfft)
        wet[pre:, ch] = y[: N - pre]
    mix = b.dry + WET * wet

    # master automation (after reverb, so stops are real stops)
    tt = np.arange(N) / SR
    pts = [(0, 1), (35.0, 1), (37.0, 0.45), (38.6, 0.0), (41.0, 0.0), (41.05, 1), (119.4, 1), (120.2, 0.7),
           (124.0, 0.7), (125.4, 1), (134.2, 1), (135.2, 0.75), (183.0, 1), (186.5, 0.0), (187, 0.0)]
    m = np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
    mix *= m[:, None]
    mix = fshape(mix, band(22, 0))  # remove any DC / subsonics

    # loudness: music to -20 LUFS, then room tone at an absolute, very low level
    meter = pyln.Meter(SR)
    mix *= 10 ** ((-20.0 - meter.integrated_loudness(mix)) / 20)
    room = rng.standard_normal((N, 2))
    room = fshape(room, lambda f: band(45, 1800, 1)(f) / np.sqrt(1 + (f / 160) ** 2))
    room /= np.sqrt((room ** 2).mean(axis=0))
    rp = [(0, -90), (1.5, -54), (35, -54), (38.6, -58), (41, -58), (49, -62), (133, -62), (135.5, -54),
          (140.5, -54), (142, -62), (181, -62), (186.6, -120), (187, -120)]
    rl = 10 ** (np.interp(tt, [p[0] for p in rp], [p[1] for p in rp]) / 20)
    mix += room * rl[:, None]
    for _ in range(3):  # -20 LUFS, with a slow transparent peak limiter holding peaks under -3 dBFS
        mix *= 10 ** ((-20.0 - meter.integrated_loudness(mix)) / 20)
        mix = limit(mix, -3.5)
    tp = true_peak(mix)
    if tp > -3.1:  # safety
        mix *= 10 ** ((-3.1 - tp) / 20)
    mix[int(186.7 * SR):] = 0.0
    return mix


# ---------------------------------------------------------------- sfx
def build_sfx():
    b = Bus()
    # soft air whoosh, 0.5 s, low band swelling into a higher band, moving slightly across
    for i, t in enumerate([13.0, 41.0, 66.0, 77.0, 94.0, 141.0, 175.0]):
        n = int(0.5 * SR)
        x = np.arange(n) / n
        w = rng.standard_normal(n)
        lo, hi = fshape(w, band(250, 1400)), fshape(w, band(900, 5000))
        s = (lo * (1 - x) + 0.6 * hi * x) * np.sin(np.pi * x ** 1.4) ** 2
        s /= np.abs(s).max()
        d = 1 if i % 2 == 0 else -1
        a = (d * (x - 0.5) * 0.9 + 1) * np.pi / 4
        b.add(t, np.stack([s * np.cos(a), s * np.sin(a)], 1), gain=0.075)
    # low soft impacts: sine drop 70 -> 40 Hz, 0.6 s, with a little noise
    for t in [49.0, 106.5]:
        s = drop(70, 40, 0.6, 0.16, 0.18)
        nb = noise_burst(0.2, 40, 350, 0.04)
        s[:len(nb)] += 0.18 * nb
        b.add(t, s, gain=0.30)
    # digit roll: very quiet fast ticks, slowing down 94.3 -> 97.5
    gaps = np.geomspace(0.04, 0.26, 34)
    gaps *= (97.5 - 94.3) / gaps.sum()
    tks = 94.3 + np.concatenate([[0], np.cumsum(gaps)])
    for i, t in enumerate(tks):
        b.add(t, noise_burst(0.012, 1800, 5200, 0.0025), pan=rng.uniform(-0.25, 0.25),
              gain=0.016 * (0.8 + 0.4 * rng.random()))
    # pen stroke 0.9 s, band-passed noise, slightly uneven amplitude
    n = int(0.9 * SR)
    s = fshape(rng.standard_normal(n), band(1400, 5500))
    wob = fshape(rng.standard_normal(n), band(0, 9))
    wob = 0.75 + 0.25 * wob / np.abs(wob).max()
    x = np.arange(n) / n
    s = s / np.abs(s).max() * wob * np.sin(np.pi * x) ** 0.6
    a = ((x - 0.5) * 0.5 + 1) * np.pi / 4
    b.add(121.0, np.stack([s * np.cos(a), s * np.sin(a)], 1), gain=0.035)

    # stamp: short low thud plus a soft click
    def stamp(f0, f1):
        s = drop(f0, f1, 0.28, 0.06, 0.04)
        nb = noise_burst(0.08, 60, 500, 0.018)
        s[:len(nb)] += 0.3 * nb
        ck = noise_burst(0.02, 900, 3200, 0.004)
        s[:len(ck)] += 0.14 * ck
        return s

    b.add(122.6, stamp(95, 48), gain=0.33)
    for t, p in [(80.5, -0.15), (81.1, 0.15)]:
        b.add(t, stamp(120, 62), pan=p, gain=0.10)
    # card settles: single short soft tone around 880 Hz, fast decay
    for t in [69.5, 86.0, 100.0, 114.0, 133.0, 150.0]:
        tt = np.arange(int(0.35 * SR)) / SR
        s = (np.sin(TAU * 880 * tt) + 0.15 * np.sin(TAU * 1760 * tt)) * np.exp(-tt / 0.055)
        s[:int(0.004 * SR)] *= ramp(int(0.004 * SR))
        b.add(t, edges(s, 0, 0.05), gain=0.018)
    # four small matched ticks
    tt = np.arange(int(0.06 * SR)) / SR
    tick = np.sin(TAU * 1250 * tt) * np.exp(-tt / 0.008)
    tick[:48] *= ramp(48)
    tick += 0.3 * np.pad(noise_burst(0.01, 1500, 4500, 0.002), (0, len(tick) - int(0.01 * SR)))
    for t in [158.6, 159.0, 159.4, 159.8]:
        b.add(t, tick, gain=0.03)
    # chain links: six soft metallic ticks, the last slightly brighter
    for i, t in enumerate(np.linspace(162.5, 165.0, 6)):
        tt = np.arange(int(0.25 * SR)) / SR
        last = i == 5
        s = np.zeros_like(tt)
        for f, a_, tau in [(2140, 1, .045), (3370, .7, .035), (5120, .45 + .4 * last, .028),
                           (6890, .2 + .45 * last, .022), (8800, .3 * last, .018)]:
            s += a_ * np.sin(TAU * f * (1 + 0.004 * i) * tt + f) * np.exp(-tt / tau)
        s[:96] *= ramp(96)
        b.add(t, edges(s, 0, 0.05), pan=-0.3 + 0.12 * i, gain=0.016 * (1.15 if last else 1.0))
    out = b.dry
    pk = np.abs(out).max()
    lim = 10 ** (-8.0 / 20)
    if pk > lim:
        out *= lim / pk
    return out


def limit(x, thr_db):
    """Look-ahead peak limiter: 5 ms block peaks, 100 ms min-hold, box-smoothed gain (no clicks)."""
    thr = 10 ** (thr_db / 20)
    blk = 240
    nb = -(-x.shape[0] // blk)
    p = np.zeros(nb * blk)
    p[: x.shape[0]] = np.abs(x).max(axis=1)
    bm = p.reshape(nb, blk).max(axis=1)
    bm = np.maximum(bm, np.maximum(np.roll(bm, 1), np.roll(bm, -1)))
    g = np.minimum(1.0, thr / np.maximum(bm, 1e-9))
    gm = g.copy()
    for k in range(1, 21):
        gm = np.minimum(gm, np.minimum(np.roll(g, k), np.roll(g, -k)))
    gs = np.convolve(gm, np.ones(41) / 41, mode="same")
    gain = np.interp(np.arange(x.shape[0]), (np.arange(nb) + 0.5) * blk, gs)
    return x * gain[:, None]


def true_peak(x, os_=8):
    """Approximate true peak (dBFS): FFT-oversample windows around the largest sample peaks."""
    blk = SR
    nb = x.shape[0] // blk
    pk = np.abs(x[: nb * blk]).reshape(nb, blk, 2).max(axis=(1, 2))
    best = 0.0
    for i in np.argsort(pk)[-10:]:
        a, e = max(0, i * blk - 2048), min(x.shape[0], (i + 1) * blk + 2048)
        for ch in range(2):
            seg = x[a:e, ch]
            X = np.fft.rfft(seg)
            y = np.fft.irfft(X, len(seg) * os_) * os_
            best = max(best, np.abs(y).max())
    return db(best)


def verify(path):
    info = sf.info(path)
    x, sr = sf.read(path, always_2d=True)
    rms = lambda a, e: db(np.sqrt((x[int(a * sr):int(e * sr)] ** 2).mean()))
    print(f"{path}\n  exists={os.path.exists(path)} sr={sr} ch={x.shape[1]} subtype={info.subtype} "
          f"frames={x.shape[0]} dur={x.shape[0] / sr:.4f}s")
    print(f"  LUFS={pyln.Meter(sr).integrated_loudness(x):.2f} samplePeak={db(np.abs(x).max()):.2f} dBFS "
          f"truePeak~{true_peak(x):.2f} dBTP")
    print(f"  RMS 39-41={rms(39, 41):.1f} dB  100-106={rms(100, 106):.1f} dB  181-187={rms(181, 187):.1f} dB  "
          f"186.8-187={rms(186.8, 187):.1f} dB")
    for a, e in [(0, 35), (41, 49), (55, 89), (89, 109), (109, 135), (135, 141), (141, 175), (175, 187)]:
        print(f"    section {a:>3}-{e:<3} RMS {rms(a, e):6.1f} dB")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    music = build_music()
    sfx = build_sfx()
    assert music.shape == (N, 2) and sfx.shape == (N, 2)
    sf.write(f"{OUT}/music.wav", music, SR, subtype="PCM_24")
    sf.write(f"{OUT}/sfx.wav", sfx, SR, subtype="PCM_24")
    verify(f"{OUT}/music.wav")
    verify(f"{OUT}/sfx.wav")
