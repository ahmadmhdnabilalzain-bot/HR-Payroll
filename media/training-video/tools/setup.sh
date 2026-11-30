#!/bin/bash
# One-time setup for the training-video pipeline (nothing here needs a login).
#   - python packages for the local voice (kokoro-onnx) and loudness (pyloudnorm)
#   - the kokoro model files (about 350 MB) into $TV_MODELS
#   - IBM Plex Sans as TTF for the burned captions (libass cannot read woff2),
#     converted from the web app's own @fontsource files into $TV_WORK/fonts
# Playwright and Chromium come from the web app's dependencies (pnpm install).
set -euo pipefail
cd "$(dirname "$0")/../../.."
WORK="${TV_WORK:-/tmp/claude-0/media/tv}"
MODELS="${TV_MODELS:-/tmp/claude-0/media/tts-models}"
mkdir -p "$WORK/fonts" "$MODELS"
pip install -q kokoro-onnx soundfile numpy pyloudnorm fonttools brotli
BASE=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s "$MODELS/kokoro-v1.0.onnx" ] || curl -sL -o "$MODELS/kokoro-v1.0.onnx" "$BASE/kokoro-v1.0.onnx"
[ -s "$MODELS/voices-v1.0.bin" ] || curl -sL -o "$MODELS/voices-v1.0.bin" "$BASE/voices-v1.0.bin"
for w in 400 500 600; do
  python3 -I -c "
from fontTools.ttLib import TTFont
f = TTFont('apps/web/node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-$w-normal.woff2')
f.flavor = None
f.save('$WORK/fonts/IBMPlexSans-$w.ttf')"
done
ls -la "$MODELS" "$WORK/fonts"
