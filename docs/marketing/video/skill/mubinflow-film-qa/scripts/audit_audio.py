"""Audio audit, the counterpart of audit_video.py.   python3 -I scripts/audit_audio.py <file> [<file> ...]   (wav, m4a, mp4)
Per file: (1) sample-step detector: a step between two samples over 0.05 of full scale and over 60 times the local
median step (a discontinuity: an unfaded edit); (2) high-frequency burst detector: 5 ms frames whose energy above
5 kHz is over 40 times the local baseline (a click or a hard attack); (3) level-step detector: a jump of over 18 dB
between 10 ms frames while the signal is above -50 dBFS (an unramped gain change or a hard start);
(4) integrated loudness, maximum short-term, true peak; (5) the entrance rule: in the first 3 s the 100 ms level
may not rise by more than 10 dB within 100 ms (levels under -50 dBFS count as -50). Prints one line per file and the first events of each kind."""
import sys, os, subprocess, numpy as np, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
SR = 48000
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
def audit(p, show=6):
    x = load(p); m = x.mean(1); n = len(m)
    d = np.abs(np.diff(m)); w = 2048; med = np.array([np.median(d[max(0, i - w): i + w]) + 1e-7 for i in range(0, len(d), 256)]); medi = np.repeat(med, 256)[: len(d)]
    steps = np.where((d > 0.05) & (d > 60 * medi))[0]; steps = steps[np.insert(np.diff(steps) > SR // 100, 0, True)] if len(steps) else steps
    hf = sosfilt(butter(4, 5000, btype="high", fs=SR, output="sos"), m); fr = SR // 200; k = len(hf) // fr
    e = (hf[: k * fr].reshape(k, fr) ** 2).mean(1); base = np.array([np.median(e[max(0, i - 100): i + 100]) + 1e-10 for i in range(k)])
    bursts = np.where((e > 40 * base) & (e > 1e-6))[0]; bursts = bursts[np.insert(np.diff(bursts) > 10, 0, True)] if len(bursts) else bursts
    f2 = SR // 100; k2 = len(m) // f2; r = 20 * np.log10(np.sqrt((m[: k2 * f2].reshape(k2, f2) ** 2).mean(1)) + 1e-9)
    lv = np.where((np.abs(np.diff(r)) > 18) & (np.maximum(r[1:], r[:-1]) > -50))[0]; lv = lv[np.insert(np.diff(lv) > 5, 0, True)] if len(lv) else lv
    hA = SR // 20; kA = len(m) // hA - 2; rA = np.maximum(-50.0, 20 * np.log10(np.sqrt(np.array([(m[i * hA: i * hA + 2 * hA] ** 2).mean() for i in range(kA)])) + 1e-9)); rises = [(round(i * hA / SR, 2), round(float(rA[i + 2] - rA[i]), 1)) for i in range(kA - 2) if rA[i + 2] - rA[i] > 10]
    rises = [r for j, r in enumerate(rises) if j == 0 or r[0] - rises[j - 1][0] > 0.15]
    h = SR // 20; kk = min(len(m), 3 * SR) // h; rr = np.maximum(-50.0, 20 * np.log10(np.sqrt(np.array([(m[i * h: i * h + 2 * h] ** 2).mean() for i in range(kk)])) + 1e-9))   # 100 ms RMS every 50 ms, floor -50 dBFS
    ent = [(round(i * h / SR, 2), round(float(rr[i + 2] - rr[i]), 1)) for i in range(kk - 2) if rr[i + 2] - rr[i] > 10]
    meter = pyln.Meter(SR); I = meter.integrated_loudness(x) if np.abs(x).max() > 1e-4 else -99
    st = max([meter.integrated_loudness(x[i:i + 3 * SR]) for i in range(0, max(1, n - 3 * SR), SR) if np.abs(x[i:i + 3 * SR]).max() > 1e-4] or [-99])
    tp = 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12); dur = n / SR
    print(f"{p.split('/')[-1]}: {dur:.1f} s | sample steps {len(steps)} | HF bursts {len(bursts)} ({len(bursts)/dur:.2f}/s) | level steps {len(lv)} | I {I:.1f} LUFS, max short-term {st:.1f}, true peak {tp:.1f} dBTP")
    print("   entrance rule (no rise over 10 dB in 100 ms in the first 3 s):", "PASS" if not ent else f"FAIL {ent[:5]}")
    vs = os.environ.get("VOICE_STEM")
    if vs and os.path.abspath(vs) != os.path.abspath(p):                 # separate speech from everything else: a word after a pause is not a fault
        xv = load(vs).mean(1); kv = min(len(xv), len(m)) // hA - 2; rv = np.maximum(-50.0, 20 * np.log10(np.sqrt(np.array([(xv[i * hA: i * hA + 2 * hA] ** 2).mean() for i in range(kv)])) + 1e-9))
        von = {round(i * hA / SR, 2) for i in range(kv - 2) if rv[i + 2] - rv[i] > 8}; act = np.convolve((np.abs(xv) > 0.004).astype(float), np.ones(int(0.06 * SR)), "same") > 0
        other = [r for r in rises if not any(abs(r[0] - s) <= 0.16 for s in von)]; st_out = [i for i in steps if i >= len(act) or not act[i]]; b_out = [i for i in bursts if i * fr >= len(act) or not act[i * fr: i * fr + fr].any()]
        print(f"   outside speech: level rises over 10 dB in 100 ms: {len(other)} {other[:6] if other else ''} | sample steps: {len(st_out)} | HF bursts: {len(b_out)} {[round(i * fr / SR, 2) for i in b_out[:8]] if b_out else ''}  (in speech: {len(rises) - len(other)} word onsets, {len(steps) - len(st_out)} steps, {len(bursts) - len(b_out)} consonants)")
    else:
        print(f"   level rises over 10 dB within 100 ms, whole file: {len(rises)}", rises[:8] if rises else "")
    if len(steps): print("   steps at", [round(i / SR, 3) for i in steps[:show]])
    if len(bursts): print("   bursts at", [round(i * fr / SR, 3) for i in bursts[:show]])
    if len(lv): print("   level steps at", [round(i * f2 / SR, 2) for i in lv[:show]])
    return dict(steps=len(steps), bursts=len(bursts), level=len(lv), I=I, st=st, tp=tp, dur=dur)
if __name__ == "__main__":
    for p in sys.argv[1:]: audit(p)
