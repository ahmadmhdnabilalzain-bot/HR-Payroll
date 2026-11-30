"""Round-trip each scene's voiceover through Whisper small.en (sherpa-onnx, weights from the
sherpa-onnx 'asr-models' release) to catch mispronounced words and figures.
Model dir: /tmp/claude-0/media/asr/sherpa-onnx-whisper-small.en"""
import glob, os
import numpy as np, soundfile as sf
import sherpa_onnx

D = "/tmp/claude-0/media/asr/sherpa-onnx-whisper-small.en"
rec = sherpa_onnx.OfflineRecognizer.from_whisper(
    encoder=f"{D}/small.en-encoder.int8.onnx", decoder=f"{D}/small.en-decoder.int8.onnx",
    tokens=f"{D}/small.en-tokens.txt", language="en", task="transcribe", num_threads=2)
for f in sorted(glob.glob("/tmp/claude-0/media/v2/vo/S*.wav")):
    y, sr = sf.read(f, dtype="float32")
    if np.abs(y).max() < 0.01:
        print(os.path.basename(f), "| (silent)"); continue
    st = rec.create_stream(); st.accept_waveform(sr, y); rec.decode_stream(st)
    print(os.path.basename(f), "|", st.result.text.strip())
