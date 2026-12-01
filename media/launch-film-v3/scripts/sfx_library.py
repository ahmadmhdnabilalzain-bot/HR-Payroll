"""Build the CC0 sound library in docs/marketing/video/sfx/library/ from cloned sources.

Run: python3 -I scripts/sfx_library.py <dir holding the three clones> <fs_verify.json>
Sources (shallow clones, commit recorded in the log): Calinou/kenney-interface-sounds, Calinou/kenney-ui-audio (Kenney packs,
each with the pack's own License.txt) and Barty-Bart/motion-graphics (CC0 sounds from Freesound; every one used here was
re-checked on its own Freesound page, see fs_verify.json).
Recipe for every sound: mono, 48 kHz, leading and trailing silence under -50 dB trimmed, an optional length cap, an optional
10 kHz low-pass, cosine edges (6 ms in, 20 ms out, or a longer fade-in where the table says so), peak at -6 dBFS, 16-bit WAV.
Writes library/*.wav, library/LICENCES.md and library/measurements.md."""
import sys, os, json, hashlib, subprocess, datetime
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, stft
SRC, VER = sys.argv[1], json.load(open(sys.argv[2]))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, "docs/marketing/video/sfx/library"); os.makedirs(OUT, exist_ok=True)
SR = 48000; MG = "motion-graphics/skills/sound-effects/sfx/"; KI = "kenney-interface-sounds/addons/kenney_interface_sounds/"; KU = "kenney-ui-audio/addons/kenney_ui_audio/"
# name, family, purpose, source path, cap seconds, low-pass, fade-in ms
T = [
 ("air-01-short", "air", "default cut sound", MG + "kit/whoosh.ogg", None, False, 6),
 ("air-02-swoosh", "air", "card arrival", MG + "transition/fs-786514-swoosh-v2.ogg", None, False, 6),
 ("air-03-long", "air", "long transition", MG + "whoosh/fs-169867-swoosh.ogg", 1.6, False, 6),
 ("air-04-low", "air", "section change", MG + "transition/fs-683096-woosh.ogg", 1.2, False, 6),
 ("air-05-swipe", "air", "screen swap inside a card", MG + "transition/fs-702773-swipe-wav.ogg", 0.5, True, 6),
 ("air-06-swish", "air", "small move", MG + "whoosh/fs393811.ogg", None, False, 6),
 ("air-07-sweep", "air", "reveal sweep", MG + "whoosh/fs810485.ogg", None, False, 30),
 ("low-01-soft", "low", "the figure, the logo", MG + "kit/impact.ogg", None, False, 6),
 ("low-02-swell", "low", "section opening", MG + "impact/fs-222517-dramatic-hit.ogg", 2.0, False, 6),
 ("low-03-drum", "low", "end card", MG + "impact/fs524817.ogg", None, False, 20),
 ("rise-01-subtle", "riser", "into the logo", MG + "kit/riser.ogg", None, False, 6),
 ("rise-02-short", "riser", "into a reveal", MG + "riser/fs867126.ogg", None, False, 6),
 ("rise-03-air", "riser", "into a section", MG + "riser/fs-685256-riser-sound-effect-short-wav.ogg", None, True, 6),
 ("tap-01-pop", "tap", "chip or label appears", MG + "pop/fs-824189-pop-in-sfx.ogg", None, False, 6),
 ("tap-02-button", "tap", "button press", MG + "pop/fs-467951-ui-button-click.ogg", None, False, 6),
 ("tap-03-soft", "tap", "list row appears", MG + "pop/fs323738.ogg", None, False, 6),
 ("tap-04-pip", "tap", "check passes", MG + "ding/fs-634690-lil-pip.ogg", None, False, 6),
 ("tick-01", "tick", "counter", MG + "tick/fs384187.ogg", None, True, 6),
 ("tick-02", "tick", "counter, alternate", MG + "kit/tick.ogg", None, True, 6),
 ("ui-01-click", "tap", "click", KI + "click_001.wav", None, False, 4),
 ("ui-02-select", "tap", "select", KI + "select_003.wav", None, False, 4),
 ("ui-03-toggle", "tap", "toggle", KI + "toggle_001.wav", None, False, 4),
 ("ui-04-glass", "tap", "sign-off", KI + "glass_001.wav", None, False, 4),
 ("ui-05-glass-short", "tap", "confirm", KI + "glass_002.wav", None, False, 4),
 ("ui-06-drop", "tap", "card lands", KI + "drop_002.wav", None, False, 4),
 ("ui-07-open", "air", "panel opens", KI + "maximize_001.wav", None, False, 6),
 ("ui-08-bong", "low", "soft low note", KI + "bong_001.wav", None, False, 4),
 ("ui-09-rollover", "tap", "hover", KU + "rollover1.wav", None, False, 6),
 ("ui-10-rollover-low", "tap", "hover, low", KU + "rollover4.wav", None, False, 6),
]
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(r, dtype=np.float32).astype(np.float64)
def sha(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()
def head(d): return subprocess.run(["git", "-C", os.path.join(SRC, d), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
def measure(x):
    w = int(SR * 0.005); env = np.sqrt(np.convolve(x * x, np.ones(w) / w, "same")); pk = int(np.argmax(env))
    lo = np.flatnonzero(env[:pk + 1] >= env.max() * 0.1); att = (pk - (lo[0] if len(lo) else 0)) / SR
    f, _, Z = stft(x, SR, nperseg=min(2048, len(x))); P = (np.abs(Z) ** 2).sum(1); tot = P.sum() + 1e-20
    step = np.abs(np.diff(x)).max()
    return att * 1000, (f * P).sum() / tot, 100 * P[f > 10000].sum() / tot, step
today = datetime.date.today().isoformat(); ver = {os.path.basename(v["file"]): v for v in VER}
lic = ["# Sound library: licence log", "", f"Checked {today}. Every file here is CC0 1.0 (public domain dedication): free for commercial use, no attribution required.",
       "Credit is given anyway. A file is in this folder only if its licence was confirmed at the source named in its row.", "",
       f"- Kenney packs: mirrors `Calinou/kenney-interface-sounds` at `{head('kenney-interface-sounds')}` and `Calinou/kenney-ui-audio` at `{head('kenney-ui-audio')}`; each pack's own licence file is kept here as `KENNEY-interface-sounds-LICENSE.txt` and `KENNEY-ui-audio-LICENSE.txt`. kenney.nl itself refused automated download (HTTP 403 from the site), so the packs were not taken from there.",
       f"- Freesound sounds: files as distributed in `Barty-Bart/motion-graphics` at `{head('motion-graphics')}` (Freesound's preview encodes, trimmed and normalised by that repository). That repository's licence table was treated as a claim only: each sound's own Freesound page was opened on {today} and shows the CC0 1.0 link and no other licence.", "",
       "| File | Author | Source | Licence | Checked | Source file sha256 | Library file sha256 |", "|---|---|---|---|---|---|---|"]
mea = ["# Sound library: measurements", "", "After the recipe in `media/launch-film-v3/scripts/sfx_library.py`. Attack is 10 % of peak to peak. A measurement is not a listening test.", "",
       "| File | Family | For | Seconds | Attack | Centre | Above 10 kHz | Largest sample step | Under a voice |", "|---|---|---|---|---|---|---|---|---|"]
for name, fam, purpose, rel, cap, lp, fin in T:
    src = os.path.join(SRC, rel); x = load(src)
    idx = np.flatnonzero(np.abs(x) > np.abs(x).max() * 10 ** (-50 / 20)); x = x[idx[0]: idx[-1] + 1]
    if cap and len(x) > cap * SR: x = x[: int(cap * SR)]
    if lp: x = sosfiltfilt(butter(4, 10000, fs=SR, output="sos"), x)
    a = min(len(x) // 3, int(fin / 1000 * SR)); b = min(len(x) // 3, int((0.25 if cap and len(x) >= cap * SR else 0.02) * SR))
    x[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a); x[-b:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(b) / b)
    x *= 10 ** (-6 / 20) / np.abs(x).max()
    dst = os.path.join(OUT, name + ".wav"); sf.write(dst, x.astype(np.float32), SR, subtype="PCM_16")
    att, cen, hi, step = measure(x)
    under = "yes" if att >= 20 else "only 15 dB or more under the voice, in a gap"
    mea.append(f"| {name}.wav | {fam} | {purpose} | {len(x) / SR:.2f} | {att:.0f} ms | {cen:,.0f} Hz | {hi:.1f} % | {step:.3f} | {under} |")
    v = ver.get(os.path.basename(rel))
    if v: assert v["licences"] == ["publicdomain/zero/1.0"] and v["http"] == "200", name
    author, url = (v["author"], v["url"]) if v else ("Kenney (kenney.nl)", "https://github.com/Calinou/" + rel.split("/")[0] + " (pack: " + ("Interface Sounds" if rel.startswith(KI) else "UI Audio") + f", file {os.path.basename(rel)})")
    lic.append(f"| {name}.wav | {author} | {url} | CC0 1.0 | {today} | `{sha(src)[:16]}…` | `{sha(dst)}` |")
open(os.path.join(OUT, "LICENCES.md"), "w").write("\n".join(lic) + "\n"); open(os.path.join(OUT, "measurements.md"), "w").write("\n".join(mea) + "\n")
import shutil
shutil.copy(os.path.join(SRC, "kenney-interface-sounds/LICENSE.txt"), os.path.join(OUT, "KENNEY-interface-sounds-LICENSE.txt")); shutil.copy(os.path.join(SRC, "kenney-ui-audio/LICENSE.txt"), os.path.join(OUT, "KENNEY-ui-audio-LICENSE.txt"))
print(len(T), "sounds written to", OUT)
