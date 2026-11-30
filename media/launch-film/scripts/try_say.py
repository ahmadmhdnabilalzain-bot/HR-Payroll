"""Try candidate spoken texts: synthesise with Kokoro, transcribe with Whisper. Usage: python3 try_say.py "text" ..."""
import sys
import numpy as np
from kokoro_onnx import Kokoro
import sherpa_onnx

k = Kokoro("/tmp/claude-0/media/tts/kokoro-v1.0.onnx", "/tmp/claude-0/media/tts/voices-v1.0.bin")
D = "/tmp/claude-0/media/asr/sherpa-onnx-whisper-small.en"
rec = sherpa_onnx.OfflineRecognizer.from_whisper(
    encoder=f"{D}/small.en-encoder.int8.onnx", decoder=f"{D}/small.en-decoder.int8.onnx",
    tokens=f"{D}/small.en-tokens.txt", language="en", task="transcribe", num_threads=2)
for t in sys.argv[1:]:
    y, sr = k.create(t, voice="bm_george", speed=0.94, lang="en-gb")
    st = rec.create_stream(); st.accept_waveform(sr, y.astype(np.float32)); rec.decode_stream(st)
    print(f"{t!r} -> {st.result.text.strip()!r}", flush=True)
