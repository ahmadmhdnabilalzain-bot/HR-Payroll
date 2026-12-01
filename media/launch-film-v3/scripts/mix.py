"""Mix for a cut, to the owner's levels, with a loudness report.
   python3 -I scripts/mix.py <name> <vo.wav> <out.wav> <cuts.json> [music_offset_s]
Levels: voice about -18 LUFS short-term; effect hits about 4 dB above the voice at their peaks, placed on cuts and in
voice gaps, never on a word; music 8 to 10 dB under the voice with a short fast duck under every hit (the voice is
never ducked); whole mix -14 LUFS integrated, true peak at or below -1 dBTP.
cuts.json: {"total": s, "cuts": [s, ...], "hits": [s, ...], "ticks": [s, ...]}  (cuts get a soft whoosh, hits a low hit)."""
import sys, json, os, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly, butter, sosfilt
name, vo_path, out_path, cuts_path = sys.argv[1:5]; moff = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
LEAD = float(sys.argv[6]) if len(sys.argv) > 6 else 0.0     # seconds of designed entrance before the picture's first frame of action; voice and events move later by this
SR = 48000; C = json.load(open(cuts_path)); C["total"] += LEAD; C["cuts"] = [x + LEAD for x in C.get("cuts", [])]; C["hits"] = [x + LEAD for x in C.get("hits", [])]; N = int(C["total"] * SR); rng = np.random.default_rng(11)
meter = pyln.Meter(SR)
def st_max(x):                      # maximum short-term loudness (3 s windows, 1 s hop)
    w = 3 * SR; v = [meter.integrated_loudness(x[i:i + w]) for i in range(0, max(1, len(x) - w), SR) if np.abs(x[i:i + w]).max() > 1e-4]
    return max(v) if v else -99.0
def mom_max(x):                     # maximum momentary-like loudness (0.4 s windows): for the hits
    w = int(0.4 * SR); v = []
    for i in range(0, max(1, len(x) - w), w // 4):
        s = x[i:i + w]; r = np.sqrt((s ** 2).mean() + 1e-12); v.append(20 * np.log10(r) - 0.691 + 3.0)   # close to K-weighted for broadband hits
    return max(v) if v else -99.0
def tp(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)
def st(x): return x if x.ndim == 2 else np.stack([x, x], 1)
def fit(x): x = x[:N]; return np.pad(x, ((0, N - len(x)), (0, 0)))
gain = lambda db: 10 ** (db / 20)
# voice
v, sr = sf.read(vo_path); v = st(resample_poly(v, SR, sr) if sr != SR else v); v = fit(np.concatenate([np.zeros((int(LEAD * SR), 2)), v]))
hi = sosfilt(butter(2, 4500, btype='high', fs=SR, output='sos'), v, axis=0)                                      # de-esser: the band above 4.5 kHz
w_ = int(0.004 * SR); env = np.sqrt(np.convolve(hi[:, 0] ** 2, np.ones(w_) / w_, "same")); thr_ = np.percentile(env[env > 1e-5], 70) if (env > 1e-5).any() else 1
gr = np.minimum(1.0, (thr_ / np.maximum(env, 1e-9)) ** 0.75); gr = np.maximum(gr, gain(-12)); k_ = np.hanning(int(0.012 * SR)); gr = np.convolve(gr, k_ / k_.sum(), "same")
v = v if os.environ.get("NO_DEESS") else v - hi * (1 - gr)[:, None] - 0.2 * hi * gr[:, None]                                                          # hard consonants are held back, the rest loses about 2 dB of top
# the voice is dry, mono and centred: no room, no widening (an earlier build added a short room; the owner heard it as an echo)
tv = np.arange(N) / SR; v *= (gain(-1.8) + (1 - gain(-1.8)) * np.clip((tv - 3.0) / 1.5, 0, 1))[:, None]                       # the voice enters 1.8 dB under its level and reaches it by 4.5 s
sf.write(os.path.splitext(out_path)[0] + "_voice.wav", v, SR, subtype="PCM_24")
v *= gain(-18.0 - st_max(v))
vo_gate = np.convolve((np.abs(v[:, 0]) > 0.01).astype(float), np.ones(int(0.03 * SR)), "same") > 0          # where a word is sounding
# music
m, sr = sf.read(os.environ.get("MUSIC", "/tmp/claude-0/media/main210/audio/music.wav")); m = st(m)[int(moff * SR):]; m = fit(m)
m *= gain((meter.integrated_loudness(v) - float(os.environ.get("MUSIC_UNDER", "9.0"))) - meter.integrated_loudness(m))
fi_ = int(1.6 * SR); m[:fi_] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(fi_) / fi_))[:, None]
bn = int(5.0 * SR); tb = np.arange(bn) / SR; benv = np.where(tb < 0.7, 10 ** (-26 * (1 - tb / 0.7) / 20), 1.0) * np.minimum(1, tb / 0.03) * (0.5 + 0.5 * np.cos(np.pi * np.clip((tb - 3.2) / 1.8, 0, 1)))   # rises evenly in decibels, holds through the first lines, then leaves
air = sosfilt(butter(2, [250, 2200], btype='band', fs=SR, output='sos'), rng.standard_normal(bn)); tone = sum(np.sin(2 * np.pi * f_ * tb) * a_ for f_, a_ in [(73.4, 1.0), (110.0, 0.6), (146.8, 0.35)])
bed = (0.3 * air / np.abs(air).max() + 0.7 * tone / np.abs(tone).max()) * benv; bed = np.stack([bed, bed], 1)                                      # the bed is mono too: no offset between channels
vlev = 20 * np.log10(np.sqrt((v[np.abs(v[:, 0]) > 0.01] ** 2).mean()) + 1e-9); bed *= gain(vlev - float(os.environ.get('BED_UNDER', '9.0'))) / (np.sqrt((bed[int(0.8 * SR): int(1.6 * SR)] ** 2).mean()) + 1e-9)
m[:bn] += bed[: min(bn, N)]                                         # the entrance belongs to the music stem
# effects: whoosh on cuts, low hit on hits, tick on ticks; moved off words by up to 0.2 s
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x)
def whoosh():
    n = int(0.36 * SR); t = np.arange(n) / n; x = rng.standard_normal(n); env = np.sin(np.pi * t) ** 2.2
    return bp(bp(x, 400, 1800) * (1 - t) + bp(x, 900, 4200) * t, 300, 9000) * env
def hit():
    n = int(0.75 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * (46 + 14 * np.exp(-t / 0.2)) * t) * np.exp(-np.maximum(0, t - 0.3) / 0.14)
    a_ = int(0.30 * SR); x[:a_] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(a_) / a_)) ** 1.5   # a swell into the hit: nothing rises more than 10 dB in 100 ms
    x[-2400:] *= np.linspace(1, 0, 2400); return x
def tick():
    n = int(0.05 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 2300 * t) * np.exp(-t / 0.009)
fx = np.zeros((N, 2)); events = []
def clear(t0, dur):                 # nudge an event to the nearest place without a word under its loudest part
    for d in [0, -0.04, 0.04, -0.08, 0.08, -0.12, 0.12, -0.16, 0.16, -0.2, 0.2, -0.26, 0.26]:
        a = int((t0 + d + dur * 0.36) * SR); b = int((t0 + d + dur * 0.64) * SR)
        if a >= 0 and b < N and not vo_gate[a:b].any(): return t0 + d
    return None
def put(t0, x, g, pan):
    i = max(0, int(t0 * SR)); x = x[: N - i]; fx[i:i + len(x), 0] += x * g * (1 - max(0, pan)); fx[i:i + len(x), 1] += x * g * (1 + min(0, pan))
for k, t0 in enumerate(C.get("cuts", [])):
    w = whoosh(); c = clear(t0 - 0.21, 0.42); events.append(("whoosh", t0, c is not None)); put((c if c is not None else t0 - 0.21), w / np.abs(w).max(), 1.0 if c is not None else 0.35, 0.3 if k % 2 else -0.3)
for t0 in C.get("hits", []):
    t0 = t0 - 0.24                                   # the swell starts early so its peak lands where the hit was
    h = hit(); c = clear(t0, 0.6); events.append(("hit", t0, c is not None)); put(c if c is not None else t0, h / np.abs(h).max(), 1.0 if c is not None else 0.4, 0)
target = st_max(v) + 4.0; fx *= gain(target - mom_max(fx[:, 0] + fx[:, 1]) + 3.0) if np.abs(fx).max() > 0 else 1
# duck the music briefly under each event (fast in, 0.2 s out); the voice is untouched
duck = np.ones(N)
for kind, t0, ok in events:
    if not ok: continue
    a = int(max(0, t0 - 0.03) * SR); b = int(min(C["total"], t0 + (0.4 if kind == "whoosh" else 0.5)) * SR); r = int(0.2 * SR)
    ri = int(0.03 * SR); a0 = max(0, a - ri); duck[a0:a] = np.minimum(duck[a0:a], np.linspace(1, gain(-7), a - a0)); duck[a:b] = np.minimum(duck[a:b], gain(-7)); e = min(N, b + r); duck[b:e] = np.minimum(duck[b:e], np.linspace(gain(-7), 1, e - b))
m *= duck[:, None]
mix = v + m + fx
g1 = gain(-14.0 - meter.integrated_loudness(mix)); v *= g1; m *= g1; fx *= g1; mix = v + m + fx     # one gain for all stems, so the report shows them as delivered
def limit(x, ceil_db=-2.0, look=0.004, rel=0.08):               # look-ahead peak limiter on the 4x oversampled envelope
    up = np.abs(resample_poly(x, 4, 1, axis=0)).max(1); env = up[: len(x) * 4].reshape(-1, 4).max(1); c = gain(ceil_db)
    g = np.minimum(1.0, c / np.maximum(env, 1e-9)); L = int(look * SR)
    g = np.array([g[max(0, i - L): i + L + 1].min() for i in range(len(g))]) if (g < 1).any() else g           # hold the reduction around each peak
    k = np.hanning(2 * L + 1); k /= k.sum(); g = np.minimum(g, np.convolve(g, k, "same"))                       # ramp into and out of it
    return x * g[:, None]
mix = limit(mix)
for _ in range(2):
    mix *= gain(-14.0 - meter.integrated_loudness(mix)); mix = limit(mix)
edge = int(0.012 * SR); mix[:edge] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(edge) / edge))[:, None]; mix[-edge * 4:] *= np.linspace(1, 0, edge * 4)[:, None]
mix = mix + (rng.random(mix.shape) - rng.random(mix.shape)) / (2 ** 23)                                          # TPDF dither, once, for the 24-bit master
sf.write(out_path, mix, SR, subtype='PCM_24')
sf.write(os.path.splitext(out_path)[0] + '_effects.wav', fx, SR, subtype='PCM_24'); sf.write(os.path.splitext(out_path)[0] + '_music.wav', m, SR, subtype='PCM_24')
row = lambda n_, x: f"| {n_} | {meter.integrated_loudness(x):.1f} | {st_max(x):.1f} | {tp(x):.1f} |"
k = gain(0); placed = sum(1 for e in events if e[2]); 
rep = [f"### {name}", "", f"Mix file `{os.path.basename(out_path)}`, {C['total']:.1f} s. Effects placed clear of words: {placed} of {len(events)} (the rest are played at reduced level).", "",
       "| Stem | Integrated LUFS | Max short-term LUFS | True peak dBTP |", "|---|---|---|---|", row("Voice", v), row("Effects", fx) if np.abs(fx).max() > 0 else "| Effects | none | | |", row("Music (after ducking)", m), row("Mix (delivered)", mix), "",
       f"Effect hits at their loudest 0.4 s: {mom_max(fx[:,0]+fx[:,1])-3.0:.1f} LUFS-like against voice short-term {st_max(v):.1f} (target +4). Music is {meter.integrated_loudness(v)-meter.integrated_loudness(m):.1f} dB under the voice (target 8 to 10).", ""]
print("\n".join(rep))
