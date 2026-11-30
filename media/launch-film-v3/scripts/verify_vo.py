"""Round-trip every voiceover line through faster-whisper small (cached) and compare with the script text.
python3 -I scripts/verify_vo.py   (reads vo/vo.json and $FILM_OUT/vo/vo_full.wav; prints each line, then the check words)"""
import json, os, re
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.environ.get("FILM_OUT", "/tmp/claude-0/media/v3"), "vo", "vo_full.wav")
vo = json.load(open(os.path.join(ROOT, "vo", "vo.json")))
y, sr = sf.read(OUT, dtype="float32")
m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " "))
CHECK = ["emiratisation", "dirhams", "wps", "mubinflow", "pdf", "uae"]
seen = {}
for l in vo["lines"]:
    seg = y[int(max(0, l["start"] - 0.3) * sr): int((l["end"] + 0.3) * sr)]
    segs, _ = m.transcribe(seg, language="en", beam_size=5, temperature=0.0)
    t = " ".join(s.text.strip() for s in segs)
    ok = norm(t).split() == norm(l["text"]).split()
    print(("OK  " if ok else "DIFF"), l["id"], "|", t, ("" if ok else "   <= " + l["text"]))
    for c in CHECK:
        if c in norm(l["text"]).replace(" ", "") or c in norm(l["text"]):
            seen[(l["id"], c)] = c in norm(t).replace(" ", "")
print("check words:", {f"{k[0]}:{k[1]}": v for k, v in seen.items()})
