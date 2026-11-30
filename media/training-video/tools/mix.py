#!/usr/bin/env python3
"""Lay a chapter's step WAVs on the timeline of its recording (steps.json)
and set the integrated loudness to -16 LUFS (pyloudnorm, BS.1770).
Usage: mix.py <chapter-id>   ->  WORK/<id>/voice.wav (24 kHz mono)
The step start times come from the walk, so the voice and the screen
cannot drift: the walk held every step for at least its voiceover.
"""
import json
import os
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

WORK = os.environ.get("TV_WORK", "/tmp/claude-0/media/tv")
TARGET = float(os.environ.get("TV_LUFS", "-16"))

cid = sys.argv[1]
d = os.path.join(WORK, cid)
steps = json.load(open(os.path.join(d, "steps.json")))
sr = 24000
total = steps["duration"] + 0.5
mix = np.zeros(int(total * sr), np.float32)
for s in steps["steps"]:
    f = os.path.join(d, "vo", f"{s['id']}.wav")
    x, r = sf.read(f, dtype="float32")
    assert r == sr, (f, r)
    a = int(s["t0"] * sr)
    mix[a:a + len(x)] += x[: max(0, len(mix) - a)]
meter = pyln.Meter(sr)
speech = mix[np.abs(mix) > 1e-4]
loud = meter.integrated_loudness(mix)
gain_db = TARGET - loud
sf.write(os.path.join(d, "voice.wav"), mix, sr, subtype="FLOAT")
import json as _j, re, subprocess
def ff(extra, dst=None):
    cmd = ["ffmpeg", "-hide_banner", "-y", "-i", os.path.join(d, "voice.wav"), "-af", extra] + (["-ar", "48000", "-c:a", "pcm_s16le", dst] if dst else ["-f", "null", "-"])
    return subprocess.run(cmd, capture_output=True, text=True).stderr
e = ff(f"loudnorm=I={TARGET}:TP=-1.5:LRA=7:print_format=json")
j = _j.loads(e[e.rindex("{"):e.rindex("}") + 1])
ff(f"loudnorm=I={TARGET}:TP=-1.5:LRA=7:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true", os.path.join(d, "voice48.wav"))
print(f"{cid}: raw {j['input_i']} LUFS -> {TARGET} LUFS two-pass loudnorm, 48 kHz, {len(mix) / sr:.1f}s")
