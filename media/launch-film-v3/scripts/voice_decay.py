"""A proxy for 'is the voice dry?': how fast the level falls when speech stops.
   python3 -I scripts/voice_decay.py <reference voice stem> <file> [<file> ...]
Pauses are found in the reference voice stem (speech, then at least 150 ms under -45 dB re its level). At each pause the
level of the 40 ms before the stop is compared with the level 100 to 140 ms after it, in every file given (aligned to the
reference by cross-correlation). A dry voice falls more than 30 dB in 100 ms; a room holds the level up."""
import sys, subprocess, numpy as np
from scipy.signal import correlate
SR = 48000
def load(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).astype(np.float64)
ref = load(sys.argv[1]); f = SR // 100; k = len(ref) // f; e = 20 * np.log10(np.sqrt((ref[: k * f].reshape(k, f) ** 2).mean(1)) + 1e-9); top = np.percentile(e, 95)
stops = [i for i in range(8, k - 20) if e[i - 6: i].mean() > top - 25 and e[i - 1] > top - 30 and (e[i + 5: i + 15] < top - 45).all()]
stops = [s for j, s in enumerate(stops) if j == 0 or s - stops[j - 1] > 20]
print(f"pauses found in the reference voice: {len(stops)}")
for p in sys.argv[1:]:
    x = load(p); n = min(len(x), len(ref), SR * 30); c = correlate(x[:n], ref[:n], mode="full", method="fft"); lag = int(np.argmax(np.abs(c))) - (n - 1)
    d = []
    for s in stops:
        a = s * f + lag
        if a - 2000 < 0 or a + 7000 > len(x): continue
        l0 = 10 * np.log10((x[a - 1920: a] ** 2).mean() + 1e-12); l1 = 10 * np.log10((x[a + 4800: a + 6720] ** 2).mean() + 1e-12); d.append(l0 - l1)
    d = np.array(d); print(f"{p.split('/')[-1]:34s} lag {lag/48:6.1f} ms | fall after 100 ms: median {np.median(d):5.1f} dB, smallest {d.min():5.1f} dB, pauses with a fall under 30 dB: {(d < 30).sum()} of {len(d)}")
