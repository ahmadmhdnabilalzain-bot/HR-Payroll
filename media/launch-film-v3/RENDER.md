# Launch film v3: final render run-book

Status (30 Nov 2026): script, voice timings, product captures and per-scene stills exist. No video has been rendered. Do not render until the owner has approved `stills/contact-sheet.png`.

Length: 203.7 s (3:24) at 30 fps = 6,111 frames, 1920x1080. Speech runs 0:10 to 3:16 (31 lines, 399 words); the first ten seconds are silent. PLAN.md said at most 300 words for 3:30; the brief's one beat per module needs more, so this is a stated deviation. Shots: 35 (PLAN asks for 70 to 90; each module has 1 to 3 shots cut on sentence starts; the kit's cursor, clicks, DimCallout and sampled-blur transitions are not used yet, which is the main remaining gap to the PLAN).

## Inputs (all in this folder)
- `vo/script.json` voiceover text, per-line pauses and speed. Voice am_fenrir, Kokoro, `lang=en-us`. TTS-only respellings: "Mubeen Flow", "H R", "U A E", "W P S", "V A T", "P D F", "I T".
- `vo/vo.json` generated timings (lines and words, seconds). `kit/src/film/vo.json` is a copy the compositions import.
- `capture/` Playwright capture of the built demo (Zarqan Demo Bank, 1440x900, deviceScaleFactor 2, HR, GM, employee, IT roles). Output goes to `kit/public/cap/` (ignored by git).
- `kit/src/film/` the compositions (`Film.tsx` order and timing from vo.json, `scenes.tsx` per-scene layout and camera, `parts.tsx` the capture window, ribbon, sample tag).

## Rebuild steps (each is cheap; run niced)
```bash
cd media/launch-film-v3
nice -n 15 python3 -I scripts/tts.py          # voice stem + vo.json (about 1 minute)
nice -n 15 python3 -I scripts/audio.py        # original music bed + preview mix
# captures, only if the app changed (serve a build on a free port, not 4173):
#   pnpm --filter @payroll/web build && (cd apps/web && pnpm exec vite preview --port 4190 --strictPort)
#   CAP_OUT=/tmp/claude-0/media/v3/cap node capture/capture.mjs 2 && cp /tmp/claude-0/media/v3/cap/*.png kit/public/cap/
cd kit && npm ci
flock /tmp/claude-0/media.lock nice -n 15 node scripts/stills.mjs   # 1280x720 stills + stills.json
cd .. && python3 -I scripts/contact.py                              # stills/contact-sheet.png
```

## Final render (after owner approval)
```bash
cd media/launch-film-v3/kit
flock /tmp/claude-0/media.lock nice -n 19 bash scripts/film.sh        # 100-frame chunks, concurrency 1, muted, retried
cd .. && flock /tmp/claude-0/media.lock nice -n 19 bash scripts/mux.sh   # concat, -16 LUFS mix, MP4 with AAC
```
Output: `/tmp/claude-0/media/v3/MubinFlow-launch-film-v3.mp4`. Cheap check first: `bash scripts/film.sh 0.25` gives 480x270 chunks (about a quarter of the pixel cost); delete `chunks/` before the full render.

## Estimated time
Not measured (a video render was not allowed before approval). The only timing is the stills: 32 full-resolution frames rendered in well under a minute after bundling, so about 1 s per frame or less on this shared machine. The film has no `ShutterBlur` yet (all intros are plain transforms), so 6,111 frames at concurrency 1 should take about 60 to 120 minutes of wall time under `nice -n 19`, plus about 2 minutes for the mux. Add time if the transitions are later upgraded to the kit's sampled blurs (8 to 16 times the cost per frame).

## Checks before sending (PLAN gate 4)
- No flicker: compare each frame with its neighbours (`study/tools/`).
- Loudness -16 LUFS integrated, true peak below -1 dBFS (`mux.sh` prints both).
- One frame per second contact sheet of the whole film, viewed.
- Rules: only built features, no compliance or regulator claims, "sign off" not "approved", British spelling, "Sample data" label on every product scene, no vendor names, prices or customers.

## Known open items
- Transitions between scenes are simple pushes, masks and rises (frame-pure); the kit's WhipPan and MaskWipe can replace them if wanted.
- Voice is the working voice (am_fenrir). Whisper check of the generated audio (`media/launch-film/scripts/verify_vo.py` pattern) not yet run.
- The warm accent is a film-only decision and is not yet recorded in LEDGER.
