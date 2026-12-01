"""Mix for reels 4 to 6, to the owner's levels (after scripts/mix.py; that file is not changed).
   python3 -I reelsB/mix_b.py Reel4        (run from media/launch-film-v3)
Voice: dry, mono, centred, the same chain as the main film (de-esser only; no room, no widening). Music: the film's dry
bed, 9 dB under the voice, with the designed entrance (a bed that rises evenly in decibels before the first word).
Effects: sounds from the CC0 library only (docs/marketing/video/sfx/library), each with cosine edges, soft attack, placed
in the gap after a line on the cuts named in the reel's sfx list, at least 12 dB under the voice. The approved sting keeps
its own sound, taken from the approved file. Whole mix -14 LUFS integrated, limiter ceiling -2 dBTP.
Writes mix.wav, mix_voice.wav, mix_music.wav, mix_effects.wav and report.md in $FILM_OUT/rb/<reel>/."""
import sys, json, os, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly, butter, sosfilt
rid = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE = os.environ.get("FILM_OUT", "/tmp/claude-0/media")
LIB = os.path.join(ROOT, "..", "..", "docs", "marketing", "video", "sfx", "library"); OUT = os.path.join(BASE, "rb", rid); os.makedirs(OUT, exist_ok=True)
vo = json.load(open(os.path.join(ROOT, "reelsB", rid, "vo.json"))); plan = json.load(open(os.path.join(ROOT, "reelsB", rid, "lines.json")))
SR = 48000; N = int(round(vo["total"] * SR)); rng = np.random.default_rng(11); meter = pyln.Meter(SR); gain = lambda db: 10 ** (db / 20)
st = lambda x: x if x.ndim == 2 else np.stack([x, x], 1)
def fit(x, n=N): x = x[:n]; return np.pad(x, ((0, n - len(x)), (0, 0)))
def tp(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)
def st_max(x):
    w = 3 * SR; v = [meter.integrated_loudness(x[i:i + w]) for i in range(0, max(1, len(x) - w), SR) if np.abs(x[i:i + w]).max() > 1e-4]; return max(v) if v else -99.0
def edges(x, ms=8):
    n = min(len(x) // 2, int(ms * SR / 1000)); r = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n); x = x.copy(); x[:n] *= r[:, None]; x[-n:] *= r[::-1, None]; return x
def rd(p):
    x, sr = sf.read(p); x = st(x.astype(np.float64)); return resample_poly(x, SR, sr, axis=0) if sr != SR else x
# voice (the chain of scripts/mix.py)
v = fit(rd(os.path.join(BASE, "reelsB", rid, "vo", "vo_full.wav")))
hi = sosfilt(butter(2, 4500, btype="high", fs=SR, output="sos"), v, axis=0); w_ = int(0.004 * SR)
env = np.sqrt(np.convolve(hi[:, 0] ** 2, np.ones(w_) / w_, "same")); thr = np.percentile(env[env > 1e-5], 70)
gr = np.maximum(np.minimum(1.0, (thr / np.maximum(env, 1e-9)) ** 0.75), gain(-12)); k_ = np.hanning(int(0.012 * SR)); gr = np.convolve(gr, k_ / k_.sum(), "same")
v = v - hi * (1 - gr)[:, None] - 0.2 * hi * gr[:, None]
tv = np.arange(N) / SR; v *= (gain(-1.8) + (1 - gain(-1.8)) * np.clip((tv - 3.0) / 1.5, 0, 1))[:, None]
v *= gain(-18.0 - st_max(v)); vlev = 20 * np.log10(np.sqrt((v[np.abs(v[:, 0]) > 0.01] ** 2).mean()) + 1e-9)
# the approved sting's own sound, from the approved file
sting_t = vo["stingFrame"] / 30; raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, "..", "..", "docs", "marketing", "video", "out", "logo", "MubinFlow_Sting_approved-v1_EnTall.mp4"), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
sg = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64); sg = edges(sg, 12)
# music: the film's dry bed from its second movement, out before the sting
m = rd(os.environ.get("MUSIC", os.path.join(BASE, "main210", "audio", "music.wav")))[int(float(plan.get("music_offset", 55.0)) * SR):]; m = fit(m)
m *= gain((meter.integrated_loudness(v) - 9.0) - meter.integrated_loudness(m[: int(sting_t * SR)]))
fi = int(1.6 * SR); m[:fi] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(fi) / fi))[:, None]
fo0 = int((sting_t - 1.2) * SR); fo1 = int((sting_t + 0.3) * SR); m[fo0:fo1] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(fo1 - fo0) / (fo1 - fo0)))[:, None]; m[fo1:] = 0
bn = int(5.0 * SR); tb = np.arange(bn) / SR
benv = np.where(tb < 0.7, 10 ** (-26 * (1 - tb / 0.7) / 20), 1.0) * np.minimum(1, tb / 0.03) * (0.5 + 0.5 * np.cos(np.pi * np.clip((tb - 3.2) / 1.8, 0, 1)))
air = sosfilt(butter(2, [250, 2200], btype="band", fs=SR, output="sos"), rng.standard_normal(bn)); tone = sum(np.sin(2 * np.pi * f_ * tb) * a_ for f_, a_ in [(73.4, 1.0), (110.0, 0.6), (146.8, 0.35)])
bed = (0.3 * air / np.abs(air).max() + 0.7 * tone / np.abs(tone).max()) * benv; bed = np.stack([bed, bed], 1)
bed *= gain(vlev - 2.3 - 6.0) / (np.sqrt((bed[int(0.8 * SR): int(1.6 * SR)] ** 2).mean()) + 1e-9); m[:bn] += bed
sgl = sg * gain((meter.integrated_loudness(v) - 7.0) - meter.integrated_loudness(sg)); i0 = int(sting_t * SR); n_ = min(len(sgl), N - i0); m[i0:i0 + n_] += sgl[:n_]
# effects: library sounds in the gap after a line
fx = np.zeros((N, 2)); events = []; L = {l["id"]: l for l in vo["lines"]}; gate = np.convolve((np.abs(v[:, 0]) > 0.01).astype(float), np.ones(int(0.03 * SR)), "same") > 0
for line, name, db in plan.get("sfx", []):
    x = edges(rd(os.path.join(LIB, name + ".wav")), 10); x = x / (np.abs(x).max() + 1e-9) * gain(vlev + 9.0 + db)       # db is against the voice's level; the peak of a soft sound sits near its level
    t0 = L[line]["end"] + 0.02 if not line.startswith("@") else float(line[1:]); i = int(t0 * SR); x = x[: N - i]
    over = gate[i + int(0.1 * SR): i + len(x)].mean() if len(x) > int(0.1 * SR) else 0.0
    fx[i:i + len(x)] += x; events.append((name, round(t0, 2), db, round(float(over), 2)))
mix = v + m + fx; g1 = gain(-14.0 - meter.integrated_loudness(mix)); v *= g1; m *= g1; fx *= g1; mix = v + m + fx
def limit(x, ceil_db=-2.0, look=0.004):
    up = np.abs(resample_poly(x, 4, 1, axis=0)).max(1); env = up[: len(x) * 4].reshape(-1, 4).max(1); c = gain(ceil_db)
    g = np.minimum(1.0, c / np.maximum(env, 1e-9)); Lk = int(look * SR)
    if (g < 1).any():
        from scipy.ndimage import minimum_filter1d
        g = minimum_filter1d(g, 2 * Lk + 1); k = np.hanning(2 * Lk + 1); k /= k.sum(); g = np.minimum(g, np.convolve(g, k, "same"))
    return x * g[:, None]
mix = limit(mix)
for _ in range(2): mix *= gain(-14.0 - meter.integrated_loudness(mix)); mix = limit(mix)
e = int(0.012 * SR); mix[:e] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(e) / e))[:, None]; mix[-e * 4:] *= np.linspace(1, 0, e * 4)[:, None]
mix = mix + (rng.random(mix.shape) - rng.random(mix.shape)) / (2 ** 23)
for n, x in (("mix", mix), ("mix_voice", v), ("mix_music", m), ("mix_effects", fx)): sf.write(os.path.join(OUT, n + ".wav"), x, SR, subtype="PCM_24")
row = lambda n_, x: f"| {n_} | {meter.integrated_loudness(x):.1f} | {st_max(x):.1f} | {tp(x):.1f} |"
body = slice(0, int((sting_t - 1.2) * SR))
rep = [f"### {rid}: mix report", "", f"{vo['total']:.2f} s. Voice left/right identical: {bool(np.allclose(v[:, 0], v[:, 1]))}.", "", "| Stem | Integrated LUFS | Max short-term LUFS | True peak dBTP |", "|---|---|---|---|",
       row("Voice", v), row("Music, entrance and sting", m), row("Effects", fx) if np.abs(fx).max() > 0 else "| Effects | none | | |", row("Mix", mix), "",
       f"Music under the voice before the sting: {meter.integrated_loudness(v[body]) - meter.integrated_loudness(m[body]):.1f} dB (target 8 to 10).", "",
       "| Effect | At (s) | Against the voice (dB) | Share of its body under a word |", "|---|---|---|---|"] + [f"| {a} | {b} | {c} | {d} |" for a, b, c, d in events] + ["", f"Events per second: {len(events) / vo['total']:.2f}."]
open(os.path.join(OUT, "report.md"), "w").write("\n".join(rep) + "\n"); print("\n".join(rep))
