"""Check the estimated word timings: cut a line's audio at the estimated start of a key word and run
Whisper small.en (sherpa-onnx) on both halves. The transcript should split exactly at that word."""
import json, os, re
import numpy as np, soundfile as sf
import sherpa_onnx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILM = os.environ.get("FILM_OUT", "/tmp/claude-0/media/v2")
tl = {s["id"]: s for s in json.load(open(os.path.join(ROOT, "src", "timeline.json")))["scenes"]}
D = "/tmp/claude-0/media/asr/sherpa-onnx-whisper-small.en"
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f"{D}/small.en-encoder.int8.onnx", decoder=f"{D}/small.en-decoder.int8.onnx",
                                                 tokens=f"{D}/small.en-tokens.txt", language="en", task="transcribe", num_threads=2)


def asr(y, sr):
    if len(y) < sr * 0.15:
        return ""
    y = np.concatenate([np.zeros(int(0.3 * sr), dtype=np.float32), y, np.zeros(int(0.3 * sr), dtype=np.float32)])
    st = rec.create_stream(); st.accept_waveform(sr, y); rec.decode_stream(st)
    return st.result.text.strip()


CHECK = [("S09", 0, 7), ("S09", 2, 13), ("S06", 2, 6), ("S06", 1, 12), ("S11", 1, 10), ("S16", 1, 9), ("S02", 0, 6), ("S04", 0, 5), ("S13", 2, 12), ("S15", 2, 6)]
for sid, li, k in CHECK:
    y, sr = sf.read(os.path.join(FILM, "vo", f"{sid}.wav"), dtype="float32")
    L = tl[sid]["lines"][li]
    w = L["words"]
    cut = int(w[k]["s"] * sr)
    a0 = int(L["rel"] * sr)
    a1 = int((L["rel"] + (L["end"] - L["start"])) * sr)
    left, right = asr(y[a0:cut], sr), asr(y[cut:a1], sr)
    print(f"{sid} L{li} word {k} '{w[k]['w']}': [{left[-38:]}] | [{right[:38]}]")
