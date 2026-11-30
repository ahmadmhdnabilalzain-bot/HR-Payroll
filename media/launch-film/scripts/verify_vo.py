"""Round-trip each scene's voiceover through a local recogniser (pocketsphinx,
model bundled in the wheel; Whisper weights are on a blocked host) as a rough
intelligibility check. Low accuracy is expected; look for dropped words only."""
import glob, os, subprocess
from pocketsphinx import Decoder, Config

for f in sorted(glob.glob("/tmp/claude-0/media/vo/S*.wav")):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", f, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    d = Decoder(Config(loglevel="FATAL"))
    d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
    print(os.path.basename(f), "|", d.hyp().hypstr if d.hyp() else "")
