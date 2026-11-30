"""Listening report for a finished file: what a person would hear, as far as a machine can tell.
   python3 scripts/listen.py <file.mp4|wav> <outdir> [expected_script.json]
1. spectrogram and waveform of the first 5 s (PNG, to be read as an image)
2. sound tags per second for the first 5 s and the top tags overall (AudioSet model, if installed)
3. transcript by a speech recogniser, compared with the script word for word"""
import sys, os, json, re, subprocess, numpy as np
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); base = os.path.splitext(os.path.basename(src))[0]
wav = os.path.join(out, base + "_16k.wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "16000", wav], check=True)
png = os.path.join(out, base + "_first5s.png")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-t", "5", "-i", src, "-filter_complex", "[0:a]asplit[a][b];[a]showspectrumpic=s=1500x420:legend=0:scale=log:fscale=log:stop=16000[s];[b]showwavespic=s=1500x200:colors=white[w];[s][w]vstack", "-frames:v", "1", png], check=False)
print("## Listening report:", os.path.basename(src)); print(); print("Spectrogram and waveform of the first 5 s:", png); print()
try:
    import torch, soundfile as sf
    from transformers import AutoFeatureExtractor, ASTForAudioClassification
    name = "MIT/ast-finetuned-audioset-10-10-0.4593"; fe = AutoFeatureExtractor.from_pretrained(name); model = ASTForAudioClassification.from_pretrained(name).eval()
    x, sr = sf.read(wav); watch = ["Click", "Pop", "Thump, thud", "Clicking", "Burst, pop", "Whoosh, swoosh, swish", "Static", "Noise", "Glitch", "Bang", "Crackle"]
    def tags(seg, k=4):
        with torch.no_grad(): p = torch.sigmoid(model(**fe(seg, sampling_rate=16000, return_tensors="pt")).logits)[0]
        top = torch.topk(p, k); w = {model.config.id2label[i]: float(p[i]) for i in range(len(p)) if model.config.id2label[i] in watch and p[i] > 0.1}
        return [(model.config.id2label[int(i)], round(float(v), 2)) for v, i in zip(top.values, top.indices)], w
    print("| Second | Top tags | Unwanted-sound tags above 0.10 |"); print("|---|---|---|")
    for s in range(0, 5):
        seg = x[s * 16000: (s + 2) * 16000]
        if len(seg) < 8000: break
        t, w = tags(seg); print(f"| {s} to {s+2} | {', '.join(f'{a} {b}' for a, b in t)} | {', '.join(f'{a} {b:.2f}' for a, b in w.items()) or 'none'} |")
    worst = {}
    for s in range(0, int(len(x) / 16000) - 1, 2):
        _, w = tags(x[s * 16000: (s + 2) * 16000])
        for a, b in w.items():
            if b > worst.get(a, (0, 0))[0]: worst[a] = (b, s)
    print(); print("Unwanted-sound tags over the whole file (highest score, at second):", ", ".join(f"{a} {b:.2f} at {s} s" for a, (b, s) in sorted(worst.items(), key=lambda z: -z[1][0])) or "none above 0.10"); print()
except Exception as e:
    print("Sound tagging not available here:", str(e)[:160]); print()
try:
    from faster_whisper import WhisperModel
    import soundfile as _sf; _x, _ = _sf.read(wav, dtype="float32"); segs, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(_x); heard = " ".join(s.text.strip() for s in segs)
    norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("moo-been flow", "mubinflow").replace("mubin flow", "mubinflow")).split()
    print("Transcript:", heard); print()
    if len(sys.argv) > 3:
        want = norm(" ".join(l["text"] for sc in json.load(open(sys.argv[3]))["scenes"] for l in sc["lines"])); got = norm(heard)
        import difflib; r = difflib.SequenceMatcher(None, want, got).ratio(); miss = [w for w in want if w not in got]
        print(f"Words in the script: {len(want)}; heard: {len(got)}; match {100*r:.0f} %. Script words not heard: {sorted(set(miss)) or 'none'}")
except Exception as e:
    print("Transcript not available:", str(e)[:160])
