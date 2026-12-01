# Reels 1 to 3: handover

1 Dec 2026, 03:15 UTC. Written on the owner's order to stop video work. Branch `claude/wip-film-reels-a`,
forked from `claude/wip-film-final` at `d6b2229`. **Nothing here is accepted, reviewed or shared. No reel has a
finished render.** No reviewer or cold viewer was commissioned. No pull request, no deploy.

## 1. State of each reel

| | Reel 1 HR and Payroll | Reel 2 CRM and Sales | Reel 3 Purchase and Inventory |
|---|---|---|---|
| Voice script (`reelsA/reelN/script.json`) | written, 150 words | written, 145 words | written, 159 words |
| Voice timings (`reelsA/reelN/vo.json`, copy in `kit/src/reelsA/reelN/`) | made, 61.7 s, 146 wpm | made, 59.4 s | made, 58.9 s |
| Beat sheet (`reelsA/reelN/beats.md`, generated) | yes, 18 shots, avg 3.15 s | yes, 17 shots, avg 3.2 s | yes, 18 shots, avg 3.0 s |
| Composition (`kit/src/reelsA/ReelN.tsx`) | `ReelA1`, 1851 frames | `ReelA2` | `ReelA3` |
| Stills read by the author | yes, two passes | **never rendered** | **never rendered** |
| Mix | made once (`reelsA/reel1/sound.json`): -14.0 LUFS, true peak -2.0 dBTP, entrance rule PASS, outside speech 0 rises, 0 steps, 0 bursts; voice correlation 1.00; voice decay median 86.7 dB | not made | not made |
| Full render | two drafts, **both faulty** (see section 4); a third was stopped at frame 350 of 1851 | none | none |
| Video audit, cut sheets, listening report, transcript check | not done on a good render | not done | not done |
| Acceptance page, reviewer, cold viewer | none | none | none |

All three are registered by one line in `kit/src/Root.tsx` (`require("./reelsA").ReelsA`), which mounts
`kit/src/reelsA/index.tsx`. `npx remotion compositions src/index.ts` lists `ReelA1`, `ReelA2`, `ReelA3`.

Copy search (`python3 reelsA/copycheck.py`): 237 voice and on-screen strings, 0 hits.

## 2. What was built (all inside `media/launch-film-v3/reelsA/` and `kit/src/reelsA/`)

- `kit/src/reelsA/kit.tsx`: the tall reel kit. `Foot` (footage, full height), `Say` (words over footage), `Plane`
  (a real screen as a card in the room or on the dark ground), `Figure` (a figure shown only at its own value),
  `Mark` (the logo's short form), `EndSting`, `FX` (ten 18-frame transitions), `Reel`, `cues`.
- `reelsA/capture/`: `capture.mjs`, `walk.mjs` (the sign-off walk), `crawl.mjs`, `probe.mjs`, `crops.py`,
  `regiontext.mjs`, `grid.py`, `gridm.py`, shot lists `shots.json`, `shots-m.json`, `shots-m23.json`.
- `reelsA/mix.py` (voice dry mono centred, bed synthesised in the script, effects only from
  `docs/marketing/video/sfx/library`), `reelsA/sound.py`, `reelsA/render.sh` (chunked sequence render with
  audit and repair), `reelsA/stills.sh`, `reelsA/beats.py`, `reelsA/copycheck.py`.

**Screens.** `kit/public/cap` was not in git when I started, so I built `origin/claude/integration-wave8`
(`f9c6e97c`), served it and captured the product myself **at phone width (430 x 1500, device scale 3)**, files
`m-*.png`. At that width a region fills a 9:16 frame and reads at phone size; the desktop crops did not. Purchase
has demo data on that build (requisitions, orders, goods received, bills with "Matched" and "Does not match"),
so the three-way-match line in reel 3 is backed by a screen I read. The main film session has since pushed its
desktop captures and `kit/public/CAPTURES.md` to `claude/wip-film-final` (`03320d93`); I did not use them.

**Footage used** (all from the first set, conformed to `kit/public/f30i`): F05a, F05c, F10b, F14b, F17, F05b,
F09 (both takes), F02c, F27 (both takes), F02a, F24a, F10a (both takes), F13, F02b, F01, F31a. **None of the 24
retake clips on `claude/footage-retakes` (`eb241c47a`) is used**: the notice arrived with the stop order. The
vertical takes V10b, V17, V27 and the phone shot S04v would replace the weakest crops (F10b, F17, F27) and give
a true "screen inside the footage" shot.

## 3. DECIDED by the controller, 1 Dec 2026 03:24 UTC (use the main film's standard); not yet applied in the code

| # | Decision | What it changes here |
|---|---|---|
| D1 | The end sting is the approved-v1 tall sting, unmodified, nothing over it, its own sound. The controller wrote "MubinFlow_StingEnTall approved-v1"; I read that as `docs/marketing/video/out/logo/MubinFlow_Sting_approved-v1_EnTall.mp4` (sha256 `2482fbfd...`), the file the main film session named. If the other file was meant, ask before rendering | `EndSting` source; the closing voice line is spoken before the sting; `mix.py` fades the reel mix out before the sting and level-matches the sting's sound only; `sound.py` and `cues` sting time |
| D2 | No fade, focus, scale or push transitions. Use the main film's approved transition palette (read it from the main film's current composition on `claude/wip-film-final`) | `FX` in `kit.tsx` and the `fx` of every shot in `Reel1.tsx`, `Reel2.tsx`, `Reel3.tsx`; then re-run `beats.py` |
| D3 | Picture leads the word by 0.2 s | default `lead` in `cues` (0.45 to 0.2) and the 0.45 in `beats.py` and `sound.py`; re-check each shot's length and the effect placing |
| D4 | Voice speed 0.81 | `"speed"` in each `script.json`; trim about 15 words a reel to stay near 60 s; re-run `tts90.py`, `sound.py`, `mix.py` |

The notes below are the detail behind these decisions and three further points from the main film session.

1. **Sting.** I end on `MubinFlow_StingEnTall.mp4` with the closing voice line over it and the sting's sound 7 dB
   under the voice. The main session says: use `MubinFlow_Sting_approved-v1_EnTall.mp4`, unmodified, nothing over
   it, its own sound level-matched only, the reel mix faded out before it starts. That means the closing line
   must be spoken before the sting, and `EndSting`, `mix.py` and `sound.py` change. Confirm which file with the
   controller first: the two files differ (sha256 `e67cfc2b...` against `2482fbfd...`).
2. **Transitions.** Reviewers refused incoming shots that scale up from an inset and cross-fades between cards.
   My `fade`, `focus`, `scale` and `push` are of that kind. Replace them with slides and opaque hand-overs,
   keeping "no kind more than twice, never twice in a row".
3. **Picture lead.** My shots start 0.45 s before their word; the accepted figure is 0.2 s, so a caption does not
   leave as its last word lands. Change the default `lead` in `cues` and re-check every shot's length.
4. **Voice speed.** I used speed 0.90 with 0.42 s gaps (146 wpm over the reel). The main session uses 0.81 for
   141 wpm. At 0.81 each script must lose about 15 words to stay near 60 s.
5. **Effects close to a line.** An effect within 0.3 s before a line masked its first word in the main film. My
   effects sit in the 0.42 s gap before each line. Check the transcript of the final mix, not the stem.
6. **Music.** Mine is a simple synthesised pad, not the film's bed (`main210/music.py`, offset 53.8). Decide
   which; either way check the level under the first sentence per line.
7. **Cut sheets** must cover cut-3 to cut+21, not cut-6 to cut+6.

## 4. Faults found and their state

| Fault | Cause | State |
|---|---|---|
| Render dies at exactly 4 minutes | one pass over the renderer's 240 s timeout | fixed: `reelsA/render.sh` renders 300-frame ranges and resumes |
| 454 pops and 1 tiled frame in the first complete render | a whole 1290 x 4500 capture as a CSS background is painted in pieces | fix written, **not yet proven**: `capture/crops.py` cuts each region to its own file, `Plane` draws it as a waited-for image. The proving render was stopped at frame 350 |
| Repeated frames 8.3 % (limit 3 %) | planes on the dark ground drift too little | drift increased in `kit.tsx`; **not re-measured** |
| Effects stem alone shows level rises | soft sounds starting from digital silence | none in the mix; say so on the acceptance page |
| Crop regions read from a scaled sheet | I read displayed pixels as true pixels | reel 1 corrected and seen in stills; **reels 2 and 3 regions were converted by arithmetic and never seen**: read every one |
| Screen-text search | `capture/regiontext.mjs` written, **never run** | run it; it writes `reelsA/screens-text.md` |

Wording dropped from reel 1 because the screen says "paid": the "Two people are paid to one account" card, the
"who left, who joined" panel ("sick day unpaid", "not paid yet"), the pay-run stepper ("Paid"), "Pays on 30
Oct". Reel 3 avoids supplier bills and payments lists ("Paid" badges).

## 5. Next steps, in order

1. Apply decisions D1 to D4 (section 3): edit scripts, `kit.tsx`, the three reel files, `mix.py`, `sound.py`, `beats.py`; re-run voice.
2. Fetch the retakes; conform the ones used; swap them in.
3. Serve the product, run `capture/regiontext.mjs`, then `stills.sh` for all three reels and read every still.
4. Reel 1 only: mix, `render.sh` at `SCALE=1`, confirm 0 pops, 0 tiled, repeated under 3 %; then `SCALE=2`.
5. `audit_video.py`, `audit_audio.py` (mix, each stem, the muxed file), `voice_decay.py`, `listen.py`,
   cut sheets; read frames; write `docs/marketing/video/acceptance/<file>.md`.
6. Independent reviewer, then cold viewer; fix; repeat until signed. Report to the controller. Then reel 2, then 3.

## 6. Set-up on a fresh machine

```bash
git fetch origin claude/wip-film-reels-a && git checkout claude/wip-film-reels-a
cd media/launch-film-v3/kit && npm ci
pip install scipy soundfile pyloudnorm kokoro-onnx faster-whisper opencv-python-headless transformers
pip install torch --index-url https://download.pytorch.org/whl/cpu
mkdir -p /tmp/claude-0/media/tts-models && cd /tmp/claude-0/media/tts-models
curl -sSLO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -sSLO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
# footage at 30 fps (about 1 minute a clip; do not run two workers on one clip)
cd media/launch-film-v3/kit && bash scripts/conform30.sh F01_take1 F02a_take1 ...
# screens: build and serve the product, capture, walk the sign-off, cut the regions
git fetch --depth 1 origin claude/integration-wave8 && git worktree add /tmp/claude-0/w8 FETCH_HEAD
(cd /tmp/claude-0/w8 && pnpm install --frozen-lockfile && pnpm --filter @payroll/web build)
(cd /tmp/claude-0/w8/apps/web && pnpm exec vite preview --port 4190 --strictPort &)
cd media/launch-film-v3/reelsA/capture
DSF=3 node capture.mjs shots-m.json && DSF=3 node capture.mjs shots-m23.json
DSF=3 VW=430 VH=1500 PRE=m- node walk.mjs && python3 crops.py
mkdir -p ../../kit/public/reelsA && cp ../../../../docs/marketing/video/out/logo/MubinFlow_Sting_approved-v1_EnTall.mp4 ../../kit/public/reelsA/   # D1
# one reel
cd media/launch-film-v3
FILM_OUT=/tmp/claude-0/media python3 -I scripts/tts90.py reelsA/reel1
python3 reelsA/sound.py reel1 h2=air-01-short w=low-01-soft ...   # see reel1/sound.json for the list used
python3 -I reelsA/mix.py reel1 && python3 reelsA/beats.py reel1 && python3 reelsA/copycheck.py
bash reelsA/render.sh ReelA1 <frames> /tmp/claude-0/media/reelsA/reel1/mix/reel1_mix.wav out.mp4
```

Render nothing else while a render runs: a second heavy job made the renderer time out. `kit/public/reelsA/`
(the sting copy and the crops) is not in git; it is listed in my local `.git/info/exclude` only.

## 7. Binding rules (unchanged)

English only, no Arabic anywhere and no mention of it; British spelling; UAE; fictional data, labelled. Never
"approved" (sign off, book, decline). No competitor named. No price, promised date, compliance or certification
claim. No screen that says "paid" or "pays on", none showing the language toggle (crop below the top bar).
Net 933,730.94 and gross 938,680.94 exactly, never a counter through false values. Approved sting and covers
frozen. True 30 fps, shots about 3.6 s, 18-frame varied transitions, voice about 141 wpm, continuous, dry, mono,
centred. Effects from the CC0 library only, soft, in voice gaps. -14 LUFS, true peak at or below -1 dBTP. No new
generated footage, nothing bought. Nothing shared until the acceptance checklist is green, a separate reviewer
has signed and the controller's detectors are clean; only the controller sends to the owner.

## 8. Blockers and open questions

- Sting: decided (D1); only the file-name reading noted there is to be confirmed.
- Reel 1 runs 61.7 s and reel 3 has 159 words; both need trimming if the voice slows to 0.81.
- Footage is 720p, enlarged 2.7 times for 9:16; it is soft. The vertical retakes help only where they exist.
- The effects and the synthesised bed have been measured, not heard by a person.
