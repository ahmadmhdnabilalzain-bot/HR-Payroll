#!/usr/bin/env bash
# Sets up a fresh Linux session to render the MubinFlow launch film.
# Verified on 30 Nov 2026 in the build container. Safe to re-run.
set -u
log() { echo "[render-setup] $*"; }

# 1. Graphics libraries Blender needs (headless, software GL)
if command -v apt-get >/dev/null 2>&1; then
  apt-get update -qq >/dev/null 2>&1
  apt-get install -y -qq libegl1 libgl1 libglu1-mesa libxi6 libxrender1 \
    libxkbcommon0 libsm6 libxxf86vm1 libxfixes3 mesa-utils \
    libgl1-mesa-dri ffmpeg >/dev/null 2>&1 && log "system libraries ok"
fi

# 2. Blender as a Python module (headless)
pip install -q bpy==5.2.5 2>&1 | tail -1
python3 -c "import bpy; print('[render-setup] blender', bpy.app.version_string)"

# 3. Voice: Kokoro am_fenrir (models about 350 MB)
M=/tmp/claude-0/media/tts-models; mkdir -p "$M"
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "$M/$f" ] || curl -sSL --fail -o "$M/$f" \
  "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
pip install -q kokoro-onnx soundfile pyloudnorm faster-whisper 2>&1 | tail -1

# 4. Node dependencies for the film (Remotion)
for d in media/launch-film-v3 media/launch-film-v3/kit; do
  [ -f "$d/package.json" ] && (cd "$d" && npm ci --silent) && log "npm ci $d"
done

# 5. Skills and plugins for 3D and motion (needs the claude CLI)
if command -v claude >/dev/null 2>&1; then
  for m in gokayfem/shader-skills viettranx/3dviz-pro-max \
           Moh4696/open-3d-skills ahujasid/blender-mcp; do
    claude plugin marketplace add "$m" --scope user >/dev/null 2>&1
  done
  for p in shader-skills@shader-skills 3dviz-pro-max@3dviz-pro-max \
           open-3d-skills@open-3d-skills; do
    claude plugin install "$p" --scope user >/dev/null 2>&1 && log "plugin $p"
  done
fi
log "done"
