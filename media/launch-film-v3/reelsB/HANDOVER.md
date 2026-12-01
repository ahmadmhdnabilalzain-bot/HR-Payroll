# Reels B (reels 4, 5, 6): handover

1 Dec 2026. Branch `claude/wip-film-reels-b`. Stopped on the controller's order (owner: stop generating and
rendering). **Nothing has been shared with anyone. No reel is accepted. No acceptance page exists yet.**

## State

| Reel | State |
|---|---|
| 4 Finance and Bookkeeping | Script, voice timings, 17-beat cut, mix and one full 1x render exist (scratch only, not in git). The picture audit of that render: 30 fps, 1,758 frames, 0 pops, 0 tiled frames, repeated frames 12.7 % (not yet split into "sting hold" and "elsewhere": must be done). **Not reviewed: no cut sheets read, no audio audit, no listening report, no reviewer, no cold viewer.** It also still uses transitions and settings the main film's standard now rules out (see "To change first") |
| 5 Hiring and Talent | Not started. 46 candidate screens captured at 1x for choosing (scratch only) |
| 6 Insights and Reports | Not started. 36 candidate screens captured at 1x for choosing (scratch only) |

## What is in git (all under `reelsB/` and `kit/src/reelsB/`, plus one line in `kit/src/Root.tsx`)

- `reelsB/build.py`: `lines.json` -> `script.json` -> `scripts/tts90.py` -> `vo.json` (also copied to `kit/src/reelsB/<Reel>/`). One continuous run of speech; the brand line is placed against the sting.
- `reelsB/mix_b.py`: the mix (voice chain of `scripts/mix.py`, dry bed 9 dB under, CC0 library sounds only, the approved sting's own sound, -14 LUFS, limiter at -2 dBTP). Writes stems and `report.md` to `/tmp/claude-0/media/rb/<Reel>/`.
- `reelsB/Reel4/lines.json` (script, sound plan), `script.json`, `vo.json`, `captures.json` (the screens captured).
- `reelsB/tools/`: `capture-walk.mjs` (sign-off walk, then routes, one page), `capture-shoot.mjs` (single screens), `crops.py` (cuts each region to its own image), `stills.mjs`, `sheet.py`, `render.sh`.
- `kit/src/reelsB/engine.tsx` (shots, transitions, caption gating), `Reel.tsx` (composer), `reel4.ts` (beats), `index.tsx` (registers `RB-Reel4`).

Not in git, by the repository's own ignore rules or because they are outside my folders: captures (`kit/public/cap/rb4-*.png`), crops and the sting copy (`kit/public/rb/`), conformed footage (`kit/public/f30i/`), voice, mix and renders (`/tmp/claude-0/media/`). All are rebuilt by the commands below.

## The stall, and the two real faults behind the bad renders

1. **Stall near frame 1,490.** The first pass of `kit/scripts/renderseq.sh` stopped three times at frame 1,488 to 1,496 with "delayRender IBM Plex Sans not cleared after 238000 ms", at concurrency 3 and 2. Frame 1,500 renders alone without error. Cause not found; it looks like a page reload whose font request never returns. Work-round that worked every time: `kit/scripts/resumeseq.sh` renders the missing range (`reelsB/tools/render.sh` does both steps). Not tried: concurrency 1; loading fonts by CSS `@font-face` instead of `loadFont`.
2. **Cards cut off on about 13 % of frames (219 and 228 "pops").** A screen card inside a `perspective` layer was painted in part: lower half of the card and the sample-data label missing, on scattered frames. Moving from CSS background to a pre-cropped `<Img>` did not cure it. Removing the 3D layer did: the card is now flat (scale and drift, no rotate, no perspective). After that: 0 pops over the test stretch and over the full render.
3. Kept in any case: every region is cut to its own small image (`crops.py`) and preloaded.

## To change first (the main film's standard, as relayed by the controller; my build differs)

1. Transitions: remove fade, focus, scale and push types. Reel 4 currently uses fade (x3), zoom (x2), pushLeft, pushUp, pushRight, pushDown, cover (x2), uncover, wipeDown, wipeRight, swing (x2), dip. Ask the main film session which types its reviewers accepted and use only those, 18 frames, no type more than twice, never twice running.
2. Picture lead 0.2 s before the first word of a line (mine: 0.14 s, `cutsOf` in `Reel.tsx`).
3. Voice speed 0.81 (mine: 0.82, `SPEED` in `build.py`; at 0.82 reel 4 is 138 words, 58.6 s, 144 words a minute, longest gap 0.45 s).
4. End sting: `docs/marketing/video/out/logo/MubinFlow_Sting_approved-v1_EnTall.mp4` unmodified with nothing over it. The picture already does this (the file plays as a video layer for the last 150 frames, hard cut from a matching dark card). **The voice's brand line is spoken over the sting and the sting's own sound is mixed under it: confirm with the main film session whether "nothing over it" includes sound**; if so, end the voice before the sting and use the sting's audio untouched.

## Next steps, in order (one reel at a time)

1. Apply the four changes above to reel 4; re-voice, re-mix, stills sheet, look at it.
2. Render at 1x, audit, then split the repeated-frame figure (sting hold exempt; the rest must be under 3 %).
3. `cutsheets.py` on every cut and read the sheets; `audit_audio.py` on stems and muxed file with `VOICE_STEM`; `voice_decay.py`; `listen.py` with the script (torch and transformers are installed in this container only).
4. Copy check of `lines.json` and every on-screen word against `docs/marketing/video/copy-standard.md` section 5, including the cold copy review.
5. Final render with `SCALE=2`. Write `docs/marketing/video/acceptance/<file>.md` (needs permission: it is outside my folders; otherwise keep it in `reelsB/`).
6. Independent reviewer, then cold viewer, then report to the controller. Only then reel 5, then reel 6.

## Set-up (fresh container)

```bash
cd media/launch-film-v3/kit && npm ci
mkdir -p /tmp/claude-0/media/tts-models && cd /tmp/claude-0/media/tts-models && for f in kokoro-v1.0.onnx voices-v1.0.bin; do curl -sSL --fail -o $f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f; done
pip install scipy kokoro-onnx soundfile pyloudnorm faster-whisper Pillow
# footage, 24 -> 30 by optical flow (give the clip names: the script's default list does not parse selects.json)
cd media/launch-film-v3/kit && bash scripts/conform30.sh F14b_take1 F02c_take1 F02a_take1 F10a_take1 F05b_take2 F09_take2 F02b_take1 F09_take1
# music bed (dry)
cd ../main210 && MUSIC_WET=0.15 python3 music.py
# captures: the demo of origin/claude/integration-wave8, served on 4190
git worktree add --detach <scratch>/w8 origin/claude/integration-wave8 && cd <scratch>/w8 && pnpm install --frozen-lockfile && pnpm --filter @payroll/web build && (cd apps/web && pnpm exec vite preview --port 4190 --strictPort &)
cd media/launch-film-v3 && VH=1600 S=<scratch> node reelsB/tools/capture-walk.mjs reelsB/Reel4/captures.json kit/public/cap 2
mkdir -p kit/public/rb && cp ../../docs/marketing/video/out/logo/MubinFlow_Sting_approved-v1_EnTall.mp4 kit/public/rb/sting_tall.mp4
# reel 4
python3 -I reelsB/build.py Reel4 && python3 reelsB/tools/crops.py reel4 && python3 -I reelsB/mix_b.py Reel4 && bash reelsB/tools/render.sh Reel4 1
```

## Inputs

- Footage: `media/footage/higgsfield/` (38 clips, picks in `selects.json`). I did not have the main session's `public/f30i`; I re-conformed 22 clips myself. I have not looked at `claude/footage-retakes` or `claude/wip-film-footage`: check them for newer clips before choosing footage for reels 5 and 6.
- Screens: I had no access to the main session's `kit/public/cap` (not in git; my request to the main film session was not answered before the stop). Reel 4 uses my own captures of the same product branch, general manager seat, after the sign-off walk, 1440 wide, cropped at page y of 195 or lower (below the top bar and its language switch).
- Reel 4 screens used: payroll journal PR-0001 (938,680.94), month locks, supplier payables tiles, aged receivables (32,375.00), budget against actual, fixed asset register, cash-flow forecast rows (payroll file 933,730.94), corporate tax workings, VAT input-tax decisions, suppliers, parallel run.
- Screens looked at and left out, with the reason: sales invoices, supplier bills, supplier payments, statement check, journals list, bank reconciliation, payroll checks (all show "paid"); VAT header and e-invoicing banner (name an authority); income statement (shows a loss of 938,680.94 because the demo has no October income posted); trial balance screen (the figure is shown as designed type instead); month-end close (0 of 8 steps); bank feed, recurring journals, depreciation run (empty).
- Sound: `docs/marketing/video/sfx/library/` only. Reel 4 uses air-04-low, air-02-swoosh, air-01-short, rise-01-subtle: six events, 0.10 a second, 14 to 16 dB under the voice.

## Rules in force

English only, no Arabic and no mention of it; British spelling; UAE; fictional data, labelled on every screen shot; never "approved"; no competitor; no price, promised date, or claim of compliance or certification; no screen saying "paid" or "pays on"; net 933,730.94 and gross 938,680.94 exactly, never counted through other values; sting frozen; covers as approved; 30 fps true; voice dry mono centred; -14 LUFS, true peak at or under -1 dBTP; no new generated footage, nothing bought; nothing shared until the checklist is green, a fresh reviewer has signed and the controller's detectors are clean.

## Blockers and open points

1. The repeated-frame figure of 12.7 % is unexplained beyond the sting's hold; it may fail P2.
2. Voice peaks reach +3.4 dBTP before the limiter (about 5 dB of limiting on the loudest words). Not yet listened for; compare with the main film's mix.
3. Two of the six sounds overlap a word for most of their length (air-04-low after line h2, rise-01-subtle after c1) at 14 to 16 dB under the voice: check the transcript, or move them.
4. Reel 4's script is not yet through the copy standard's cold review. "Run it beside your current system" and "The forecast shows whether the account covers the run" follow the standard's own examples; "Each supplier's payment account is signed off before use" follows the screen's wording.
5. Footage I would want and do not have: S02 (laptop on a desk), S08 (finance desk, two monitors), S04 (phone held to camera), S03 (meeting-room display), V27 and V10b (vertical takes of two people). Without them the screens sit as cards over dimmed footage, not on a device in the scene.
6. The scratch worktree of the product branch and the preview server were in this container only and are gone with it.

## Addendum, 03:30 UTC: three messages that reached this session only after the stop

They were queued at 02:25 and 02:44 but were delivered after the handover above was pushed. Nothing was fetched,
rendered or changed because of them; they are recorded here so the next session starts from them. They correct two
statements above: the main film session did answer, and the retake footage does exist.

1. **Captures are available** (main film session). `claude/wip-film-final` at `03320d93` holds `media/launch-film-v3/kit/public/cap` (200+ PNG, 2880x1800), `cap1x` and `kit/public/CAPTURES.md` (what each file is, usable regions, barred files, the recipe). Fetch with `git checkout origin/claude/wip-film-final -- media/launch-film-v3/kit/public/cap media/launch-film-v3/kit/public/cap1x media/launch-film-v3/kit/public/CAPTURES.md`; do not commit them on this branch. Every `w8-*` and `v-*` file is unchecked for wording and for figures that tie: read each region at full size first. Barred as they are: home, w8-home, x-home, payrun-review, payrun-pay, x-payrun, the left table of L5/L6/L7, x-audit and audit*, x-journals, x-trial, x-docs. `L10-journal-pr`: crop above its last row. Decide per screen whether to keep my own `rb4-*` captures or use these; reel 4's regions were chosen on mine.
2. **Crop rule**: below the top bar, page y of 96 or more at 1440 wide; edges between elements, never through a word; no empty state; one period only. My reel 4 crops start at y 195 or lower, but several cut a table at a column edge: re-check each against "never through a word".
3. **Retake footage exists** (controller). 24 clips on `claude/footage-retakes` (head `eb241c47a`): S01 to S08 screen shots, S04v vertical phone, the manager R-clips, V10b, V17, V27, V31a, with `manifest-retakes-2026-12-01.json`. Fetch with `git fetch origin claude/footage-retakes && git checkout origin/claude/footage-retakes -- media/footage/higgsfield`; read-only. This removes blocker 5: the S-clips can carry the screen on a device in the scene. Check that the manager looks the same from clip to clip.
4. **Voice and mix, the main film's settings**: speed 0.81; gaps of 0.5 s or less measured from `vo.json`; `scripts/mix.py` with `NO_DEESS=1 MUSIC_UNDER=10.6`; bed from `MUSIC_WET=0.12 python3 main210/music.py`; music offset 53.8 for a 60 s reel (the bed is near silent at 36 to 44 s and 108 to 140 s). My `mix_b.py` differs on each point (de-esser on, 9 dB under, wet 0.15, offset 55.0) and does not duck the music under the first sentence: either bring it into line or use `scripts/mix.py` with library sounds added.
5. **Sting, settled**: the approved tall file unmodified as the last layer; the group name before it, never over it; **keep the sting's own sound, level-matched only, and fade the reel mix out before it starts.** So the brand line must not be spoken over the sting: this answers "To change first", point 4. Reel 4's script must end its voice before the sting (drop or move line e1) and `mix_b.py` must stop mixing voice into the last five seconds.
6. **What the main film's reviewers refused** (apply before any review of a reel): shots that scale up from an inset; cards that cross-fade through each other (use slides or opaque hand-overs); captions that vanish as their last word lands; a figure counting through false values; a question not answered in the next shot; card crops through words; the "Sample data" label printed over a card; music not ducked under the first sentence; cut sheets that miss the body of a transition (use frames cut-3 to cut+21). In reel 4 this rules out the zoom, fade and dip transitions and the card's scale-in entrance, and the question "who checked this?" is followed by a footage shot, not by its answer.
