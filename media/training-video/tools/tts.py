#!/usr/bin/env python3
"""Local neural voiceover with kokoro-onnx (no cloud).

  tts.py <chapter-id>...      one WAV per step plus durations.json
  tts.py --audition           the same two paragraphs in every candidate voice

Needs: pip install kokoro-onnx soundfile numpy pyloudnorm, and the model
files kokoro-v1.0.onnx and voices-v1.0.bin in $TV_MODELS.
Step WAVs are raw voice (24 kHz); loudness is set once per chapter
mix in compose.mjs, because loudness of a one-sentence clip is unreliable.
"""
import json
import os
import sys
import time

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODELS = os.environ.get("TV_MODELS", "/tmp/claude-0/media/tts-models")
WORK = os.environ.get("TV_WORK", "/tmp/claude-0/media/tv")
VOICE = os.environ.get("TV_VOICE", "bm_george")
SPEED = float(os.environ.get("TV_SPEED", "0.95"))
LEAD = 0.10   # seconds of silence before each step's speech
TAIL = 0.05


def lang_of(voice: str) -> str:
    return "en-gb" if voice.startswith("b") else "en-us"


def load() -> Kokoro:
    return Kokoro(os.path.join(MODELS, "kokoro-v1.0.onnx"), os.path.join(MODELS, "voices-v1.0.bin"))


def speak(k: Kokoro, text: str, voice: str, speed: float):
    samples, sr = k.create(text, voice=voice, speed=speed, lang=lang_of(voice))
    return np.asarray(samples, dtype=np.float32), sr


def chapter(k: Kokoro, cid: str) -> None:
    d = os.path.join(WORK, cid)
    steps = json.load(open(os.path.join(d, "steps-in.json")))
    os.makedirs(os.path.join(d, "vo"), exist_ok=True)
    durations, t0 = {}, time.time()
    for s in steps:
        x, sr = speak(k, s["say"], VOICE, SPEED)
        pad_a, pad_b = np.zeros(int(LEAD * sr), np.float32), np.zeros(int(TAIL * sr), np.float32)
        y = np.concatenate([pad_a, x, pad_b])
        sf.write(os.path.join(d, "vo", f"{s['id']}.wav"), y, sr, subtype="PCM_16")
        durations[s["id"]] = round(len(y) / sr, 3)
    json.dump(durations, open(os.path.join(d, "vo", "durations.json"), "w"), indent=1)
    words = sum(len(s["say"].split()) for s in steps)
    total = sum(durations.values())
    print(f"{cid}: {len(steps)} steps, {words} words, {total:.1f}s speech "
          f"({words / total:.2f} words/s), {time.time() - t0:.1f}s to synthesise, voice {VOICE} x{SPEED}")


def audition(k: Kokoro) -> None:
    text = ("Home opens with one sentence: what needs attention before pay. "
            "Today it says two bank details are missing, and pay is held until they are fixed. "
            "To go anywhere, press Command K, or click Search. Type a name or an action, then press Enter. "
            "Click Sign off only when every check is clear; if a check is amber, click Fix first.")
    out = os.path.join(WORK, "audition")
    os.makedirs(out, exist_ok=True)
    for v in ["bm_george", "bm_lewis", "bm_fable", "am_michael", "am_adam", "am_fenrir"]:
        for sp in (0.95,):
            t0 = time.time()
            x, sr = speak(k, text, v, sp)
            sf.write(os.path.join(out, f"{v}-{sp}.wav"), x, sr, subtype="PCM_16")
            n = len(text.split())
            print(f"{v} x{sp}: {len(x) / sr:.1f}s, {n / (len(x) / sr):.2f} words/s, "
                  f"peak {np.abs(x).max():.2f}, rms {np.sqrt((x ** 2).mean()):.3f}, synth {time.time() - t0:.1f}s")


if __name__ == "__main__":
    args = sys.argv[1:]
    kk = load()
    if args == ["--audition"]:
        audition(kk)
    else:
        ids = args
        if ids == ["all"]:
            ids = [c["id"] for c in json.load(open(os.path.join(os.path.dirname(__file__), "..", "chapters.json")))["chapters"]]
        for c in ids:
            chapter(kk, c)
