"""Mix for a reel, to the owner's levels, with stems and a report.
   python3 -I reelsA/mix.py <reel dir name, e.g. reel1> [outdir]
In : reelsA/<reel>/vo.json (timings), reelsA/<reel>/sound.json (sting start and the effects placed on cuts),
     $FILM_OUT/reelsA/<reel>/vo/vo_full.wav (the voice stem from scripts/tts90.py),
     docs/marketing/video/sfx/library/*.wav (CC0 sounds; LICENCES.md), the approved tall sting's own sound.
Out: <outdir>/<reel>_mix.wav and _voice / _music / _effects / _sting stems (48 kHz, 24 bit), <outdir>/<reel>_mix.md.
Rules kept: the voice is dry, mono and centred (no room, no widening, identical in both channels); a designed
entrance (a bed that rises evenly in decibels before the first word; nothing rises more than 10 dB in 100 ms);
effects come only from the library, are edge-faded, sit about 12 dB under the voice and are moved off words;
music is 9 dB under the voice; the whole is -14 LUFS integrated with a true peak at or below -2 dBTP before encoding."""
import sys, os, json, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); REPO = os.path.dirname(os.path.dirname(ROOT))
reel = sys.argv[1]; FILM = os.environ.get("FILM_OUT", "/tmp/claude-0/media"); out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(FILM, "reelsA", reel, "mix")
os.makedirs(out, exist_ok=True); SR = 48000; LIB = os.path.join(REPO, "docs/marketing/video/sfx/library")
vo = json.load(open(os.path.join(HERE, reel, "vo.json"))); S = json.load(open(os.path.join(HERE, reel, "sound.json")))
total = S["total"]; N = int(round(total * SR)); t = np.arange(N) / SR; rng = np.random.default_rng(7); meter = pyln.Meter(SR)
gain = lambda db: 10 ** (db / 20)
def tp(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)
def st(x): return x if x.ndim == 2 else np.stack([x, x], 1)
def fit(x): x = x[:N]; return np.pad(x, ((0, N - len(x)), (0, 0)))
def cosfade(x, a, b):                                   # cosine edges, seconds
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na))[:, None] if x.ndim == 2 else (0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na))
    if nb: x[-nb:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(nb) / nb))[:, None] if x.ndim == 2 else (0.5 + 0.5 * np.cos(np.pi * np.arange(nb) / nb))
    return x
def st_max(x):
    w = 3 * SR; v = [meter.integrated_loudness(x[i:i + w]) for i in range(0, max(1, len(x) - w), SR) if np.abs(x[i:i + w]).max() > 1e-4]; return max(v) if v else -99.0

# ---- voice: dry, mono, centred
v, sr = sf.read(os.path.join(FILM, "reelsA", reel, "vo", "vo_full.wav")); v = v.mean(1) if v.ndim == 2 else v
v = resample_poly(v, SR, sr); v = np.pad(v[:N], (0, max(0, N - len(v))))
hi = sosfilt(butter(2, 4500, btype="high", fs=SR, output="sos"), v)                                  # de-esser on the band above 4.5 kHz
w_ = int(0.004 * SR); env = np.sqrt(np.convolve(hi ** 2, np.ones(w_) / w_, "same")); thr = np.percentile(env[env > 1e-5], 70)
gr = np.maximum(np.minimum(1.0, (thr / np.maximum(env, 1e-9)) ** 0.75), gain(-12)); k_ = np.hanning(int(0.012 * SR)); gr = np.convolve(gr, k_ / k_.sum(), "same")
v = v - hi * (1 - gr) - 0.2 * hi * gr
v *= gain(-1.8) + (1 - gain(-1.8)) * np.clip((t - 3.0) / 1.5, 0, 1)                                  # enters 1.8 dB under its level, there by 4.5 s
v = st(v); v *= gain(-18.0 - st_max(v))
gate = np.convolve((np.abs(v[:, 0]) > 0.008).astype(float), np.ones(int(0.03 * SR)), "same") > 0     # where a word is sounding
vI = meter.integrated_loudness(v)

# ---- music: an original bed, synthesised here (no samples, no library, nothing copyrighted); mono, no reverb
sting_at = S["sting"]
CH = [(73.42, 110.0, 146.83, 164.81, 220.0), (61.74, 92.5, 123.47, 146.83, 185.0), (49.0, 98.0, 146.83, 196.0, 220.0), (55.0, 110.0, 164.81, 185.0, 220.0)]   # D sus2, B minor, G add9, A sus
seg = 7.5; m = np.zeros(N)
for i in range(int(np.ceil(total / seg)) + 1):
    a = i * seg - 0.9; e = np.clip((t - a) / 1.8, 0, 1) * np.clip((a + seg + 1.8 - t) / 1.8, 0, 1); e = np.sin(e * np.pi / 2) ** 2      # chords cross-fade over 1.8 s
    if e.max() <= 0: continue
    for j, f in enumerate(CH[i % 4]):
        for det, amp in ((-0.35, 0.5), (0.3, 0.5)):
            m += e * amp * (1.0 if j < 2 else 0.55) * (1 + 0.12 * np.sin(2 * np.pi * (0.11 + 0.03 * j) * t + j)) * (np.sin(2 * np.pi * (f + det) * t) + 0.22 * np.sin(2 * np.pi * 2 * (f + det) * t + 1.0))
air = sosfilt(butter(2, [300, 1800], btype="band", fs=SR, output="sos"), rng.standard_normal(N)); m = m / np.abs(m).max() + 0.05 * air / np.abs(air).max()
m = sosfilt(butter(2, 2600, btype="low", fs=SR, output="sos"), m)
first = vo["lines"][0]["start"]; up = float(S.get("entrance_lift", 10.0))                             # the entrance: the bed rises evenly in decibels to just under the
ent = np.where(t < first, 10 ** (-34 * (1 - t / first) / 20), 1.0) * np.minimum(1, t / 0.04)          # voice before the first word, holds, then settles to its level by 5 s
ent = ent * 10 ** (up * (0.5 + 0.5 * np.cos(np.pi * np.clip((t - 2.2) / 2.8, 0, 1))) / 20)
tail = np.clip((sting_at + 0.5 - t) / 0.9, 0, 1); tail = np.sin(tail * np.pi / 2) ** 2               # leaves as the sting begins
m = st(m * tail); m *= gain(vI - float(S.get("music_under", 9.0)) - meter.integrated_loudness(m[int(6 * SR): int(sting_at * SR)])); m *= ent[:, None]

# ---- the approved sting's own sound, as delivered, under the closing line
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(REPO, "docs/marketing/video/out/logo/MubinFlow_StingEnTall.mp4"), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
sg = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64); sg = cosfade(sg, 0.02, 0.05)
stg = np.zeros((N, 2)); i0 = int(sting_at * SR); stg[i0:i0 + len(sg)] += sg[: N - i0]
stg *= gain(vI - float(S.get("sting_under", 7.0)) - meter.integrated_loudness(sg))

# ---- effects: library sounds only, soft, in the gaps
fx = np.zeros((N, 2)); events = []
def clear(t0, dur):
    for d in [0, -0.03, 0.03, -0.06, 0.06, -0.1, 0.1, -0.14, 0.14, -0.18, 0.18, -0.24, 0.24]:
        a = int((t0 + d + dur * 0.3) * SR); b = int((t0 + d + dur * 0.7) * SR)
        if a >= 0 and b < N and not gate[a:b].any(): return t0 + d
    return None
vst = st_max(v)
for ev in S.get("effects", []):
    x, sr = sf.read(os.path.join(LIB, ev["file"])); x = x.mean(1) if x.ndim == 2 else x; x = resample_poly(x, SR, sr) if sr != SR else x
    x = sosfilt(butter(2, float(ev.get("lowpass", 5000)), btype="low", fs=SR, output="sos"), x); x = cosfade(x, min(0.3, 0.62 * len(x) / SR), 0.03); dur = len(x) / SR; t0 = ev["t"] + ev.get("offset", 0.0); c = clear(t0, dur)
    lev = ev.get("under", 12.0) + (0 if c is not None else 8.0)                                       # a sound that cannot be moved off a word plays 8 dB lower
    w = int(0.4 * SR); pk = max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, max(1, len(x) - w + 1), max(1, w // 4))) if len(x) > w else np.sqrt((x ** 2).mean())
    g = gain(vst - lev) * 10 ** (-vst / 20) * 0 + gain(vst - lev - (20 * np.log10(pk + 1e-12) - 0.691 + 3.0))
    i = max(0, int((c if c is not None else t0) * SR)); x = x[: N - i]; fx[i:i + len(x)] += (x * g)[:, None]
    events.append((ev["file"], round(c if c is not None else t0, 2), c is not None, lev))

mix = v + m + stg + fx
g1 = gain(-14.0 - meter.integrated_loudness(mix)); v *= g1; m *= g1; stg *= g1; fx *= g1; mix = v + m + stg + fx
def limit(x, ceil_db=-2.0, look=0.004):
    up = np.abs(resample_poly(x, 4, 1, axis=0)).max(1); env = up[: len(x) * 4].reshape(-1, 4).max(1); g = np.minimum(1.0, gain(ceil_db) / np.maximum(env, 1e-9)); L = int(look * SR)
    if (g < 1).any():
        idx = np.where(g < 1)[0]; g2 = g.copy()
        for i in idx: g2[max(0, i - L): i + L + 1] = np.minimum(g2[max(0, i - L): i + L + 1], g[i])
        k = np.hanning(2 * L + 1); k /= k.sum(); g = np.minimum(g2, np.convolve(g2, k, "same"))
    return x * g[:, None]
mix = limit(mix)
for _ in range(2): mix *= gain(-14.0 - meter.integrated_loudness(mix)); mix = limit(mix)
edge = int(0.012 * SR); mix[:edge] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(edge) / edge))[:, None]; mix[-edge * 4:] *= np.linspace(1, 0, edge * 4)[:, None]
mix = mix + (rng.random(mix.shape) - rng.random(mix.shape)) / (2 ** 23)
P = lambda s: os.path.join(out, f"{reel}_{s}.wav")
for name, x in (("mix", mix), ("voice", v), ("music", m), ("effects", fx), ("sting", stg)): sf.write(P(name), x, SR, subtype="PCM_24")
row = lambda n_, x: f"| {n_} | {meter.integrated_loudness(x):.1f} | {st_max(x):.1f} | {tp(x):.1f} |" if np.abs(x).max() > 1e-5 else f"| {n_} | none | | |"
words = sum(len(l["text"].split()) for l in vo["lines"]); gaps = [round(b["start"] - a["end"], 2) for a, b in zip(vo["lines"], vo["lines"][1:])]
rep = [f"### {reel}: mix report", "", f"`{reel}_mix.wav`, {total:.2f} s. Voice: {words} words, first word {vo['lines'][0]['start']:.2f} s, last word ends {vo['lines'][-1]['end']:.2f} s, {words / total * 60:.0f} words a minute over the whole reel; longest gap between lines {max(gaps):.2f} s.", "",
       "| Stem | Integrated LUFS | Max short-term LUFS | True peak dBTP |", "|---|---|---|---|", row("Voice", v), row("Music", m), row("Sting (its own sound)", stg), row("Effects", fx), row("Mix (delivered)", mix), "",
       f"Music is {meter.integrated_loudness(v) - meter.integrated_loudness(m[int(6 * SR): int(sting_at * SR)]):.1f} dB under the voice after the entrance (target 8 to 10). Voice left/right correlation {np.corrcoef(v[:, 0], v[:, 1])[0, 1]:.2f}. Effects: {len(events)} in {total:.0f} s ({len(events) / total:.2f} a second), {sum(1 for e in events if e[2])} clear of words.", "",
       "| Effect | At (s) | Clear of words | dB under the voice |", "|---|---|---|---|"] + [f"| {f} | {a} | {'yes' if c else 'no, lowered'} | {l:.0f} |" for f, a, c, l in events]
open(os.path.join(out, f"{reel}_mix.md"), "w").write("\n".join(rep) + "\n"); print("\n".join(rep))
