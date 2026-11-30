# Launch film v3: final render run-book

Status (30 Nov 2026): script, voice timings, product captures and per-scene stills exist. No video has been rendered. Do not render until the owner has approved `stills/contact-sheet.png`.

Length: 182.7 s (3:03) at 30 fps = 5,481 frames, 1920x1080. Speech runs 0:11 to 2:53 (28 lines, 328 words, under the 330 cap); the first eleven seconds are silent. Shots: 91 (PLAN asks for 70 to 90), listed in `kit/src/film/shotlist.ts`, each cut on the first word of the phrase it shows (`at: [line, word index]`). Every product shot is a crop of a real capture, zoomed to the one figure or control the line is about, with cursor, click ripple, a state swap on click (capture before/after), a highlight ring, a DimCallout, and kit transitions (WhipPan, MaskWipe, PushSlide, ShareElementMorph, in-shot blur-in). Stills only so far: no video has been rendered.

Whisper check (faster-whisper small, `scripts/verify_vo.py`): WPS, dirhams (as 933,730 dirhams), PDF, UAE and the VAT read back correctly. MubinFlow is respelled "Moo-been Flow" for the TTS (the plain spelling is read "Myoo-bin"); Whisper writes it "MOBIN FLOW". Emiratization is spoken "Emiratization" and transcribed "Emeratization". Rerun the check after any change to the script.

## Inputs (all in this folder)
- `vo/script.json` voiceover text, per-line pauses and speed. Voice am_fenrir, Kokoro, `lang=en-us`. TTS-only respellings: "Moo-been Flow", "H R", "U A E" (line v04 only), "W P S", "V.A.T.", "P D F files", "I T", "Emiratization".
- `vo/vo.json` generated timings (lines and words, seconds). `kit/src/film/vo.json` is a copy the compositions import.
- `capture/` Playwright capture of the built demo (Zarqan Demo Bank, 1440x900, deviceScaleFactor 2, HR, GM, employee, IT roles). Output goes to `kit/public/cap/` (ignored by git).
- `kit/src/film/` the compositions (`Film.tsx` order and timing from vo.json, `scenes.tsx` per-scene layout and camera, `parts.tsx` the capture window, ribbon, sample tag).

## Rebuild steps (each is cheap; run niced)
```bash
cd media/launch-film-v3
nice -n 15 python3 -I scripts/tts.py          # voice stem + vo.json (about 1 minute)
nice -n 15 python3 -I scripts/audio.py        # original music bed + preview mix
# captures (capture.mjs for pages, capture-ledger.mjs for the sign-off walk), only if the app changed (serve a build on a free port, not 4173):
#   pnpm --filter @payroll/web build && (cd apps/web && pnpm exec vite preview --port 4190 --strictPort)
#   CAP_OUT=/tmp/claude-0/media/v3/cap node capture/capture.mjs 2 && cp /tmp/claude-0/media/v3/cap/*.png kit/public/cap/
cd kit && npm ci
flock /tmp/claude-0/media.lock nice -n 15 node scripts/stills.mjs   # one 1280x720 still per shot + stills.json
cd .. && python3 -I scripts/contact.py                              # stills/contact-sheet.png and zoom-check.png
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
