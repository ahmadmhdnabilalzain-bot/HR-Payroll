# Film work: handover

1 Dec 2026, about 02:55 UTC. Written by the bank-film session on the owner's order to stop and hand over. It is
meant for someone with no memory of that session. Nothing in this page has been shared with the owner as a
video; **no film is signed**.

## 1. Where things stand in one screen

| Film | State | Verdict |
|---|---|---|
| Bank main film, opening 0–44.6 s (16:9) | Candidate 9 exists; picture checks pass, one sound check fails (the entrance, section 3) | **Not signed.** Candidates 5 and 7 were each refused by an independent reviewer and a cold viewer |
| Bank main film, rest (to about 3:00) | Not started in the new standard. An older 3:07 cut exists (`out/MubinFlow_Main_16x9_v2.mp4`) and was **rejected by the owner** as slow | – |
| Reels 1–3 (HR and Payroll, CRM and Sales, Purchase and Inventory) | Being built by the reels-A session, branch `claude/wip-film-reels-a` (not on the remote when this was written) | Unknown to this session |
| Reels 4–6 (Finance and Bookkeeping, Hiring and Talent, Insights and Reports) | Being built by the reels-B session, branch `claude/wip-film-reels-b` (not on the remote when this was written) | Unknown to this session |
| Platform overview | **Out of scope** (owner, 1 Dec) | – |
| Logo sting | Approved by the owner and **frozen** | Do not rebuild |
| Covers | Approved by the owner and **frozen** | Do not rebuild |

The old reels in `out/MubinFlow_Reel*_v1.mp4` are superseded (24 fps era); do not ship them.

## 2. Rules that bind every film (owner's, latest wins)

- **Nothing is shared with the owner** until: (1) the acceptance checklist is 100 % green and written in
  `acceptance/<file>.md`; (2) a reviewer who is not the author has read per-cut contact sheets and the listening
  report and signed; (3) a cold-viewer review; (4) the controller's own detectors are clean. Deliveries go
  through the controller session, never straight to the owner's chat.
- Push **only** to the film branches. Never open a pull request, never touch Render, never push elsewhere. The
  film is not on the deploy path. The local tag `sting-master-v1` is not pushed.
- UAE only. British spelling. Product name exactly "MubinFlow". **No Arabic anywhere**, and no mention of
  Arabic, bilingual or right-to-left. The owner's own file `MubinFlow_Product_Launch_Video_Strategy_v2.md` is
  never edited.
- Decisions are "sign off / book / decline". Never claim compliance, certification, or acceptance by any
  authority or bank; at most "independent certification is planned". No prices, no dates promised, no real bank
  named, no other product named. The client is "the bank".
- The product prepares, checks, records, posts and sends a file. No line or readable screen says anyone is
  paid, paid on time or "Paid". The salary file "is sent" only "where your bank's channel is connected".
- Figures exactly as the app shows them: net 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held;
  October against September minus 19,669.06 (September 953,400.00); leaver settlement 191,702.27.
- Product screens are ink, paper and grey only; the film adds one warm accent, `#F0B65A`. Fictional data only,
  labelled "Sample data · Zarqan Demo Bank" on every product shot.
- Never AI-generated video for screens, numbers, logos or readable text: real captures are composited in.
- Standard: true 30 fps; footage conformed 24 to 30 by optical flow at normal speed; average shot 3.0–3.8 s;
  transitions 16–20 frames, no type more than twice and never twice in a row; voice about 141 words a minute
  with no gap over 0.5 s; picture matches the line.
- Sound: −14 LUFS integrated, true peak at or under −1 dBTP, voice dry, mono, centred; music 8–10 dB under the
  voice **measured line by line**; few soft effects; a designed entrance.
- Brand is said **MUE-bin Flow** (section 7).
- Do not buy, upgrade or top up anything on Higgsfield. Do not flag the balance again.
- If a tool call is refused by the permission system, do not work around it.

The checklist is `acceptance/README.md` (P1–P12 picture, A1–A8 sound). Copy rules: `copy-standard.md`.
Mistakes already made, so they are not repeated: `skill/mubinflow-film-qa/references/mistakes-log.md` and
section 5 below. The reusable method is the skill in `skill/mubinflow-film-qa/`.

## 3. The bank film's opening in detail

Composition `Look2` in `media/launch-film-v3/kit/src/fast/Look2.tsx`; shared parts in `kit/src/fast/Fast.tsx`
and `kit/src/main/parts.tsx`; script `media/launch-film-v3/look2/script.json`; word timings `look2/vo.json`;
effect times `look2/cuts.json`.

Shots, in order (12 voice lines, 1,337 frames):

| Line | Voice | Picture |
|---|---|---|
| k0 | Every month, your organisation makes a promise to its people: payroll. | Skyline; "Every month, / a promise: / payroll." |
| k1 | Every name. Every figure. Checked before it is sent. | Empty office; "Every name. / Every figure. / Checked." |
| k2, k3 | Behind that promise sit hours, leave, visas, bank details, loans and sign-offs, each held in a different place. | Two shots of a man at work; six labels appear on their words |
| k4 | And one question takes days to answer: | Man at a window at dusk |
| k5 | why is it this number? | AED 933,730.94, shown whole |
| k6 | MubinFlow answers it. | The frozen sting's wordmark |
| k8 | The answer is on the page: who left, who joined, what changed. | A table built in type: September 953,400.00, each change, October 933,730.94 |
| k7 | One platform for your people, your payroll, your finance and your controls. | Four cards, one per word |
| k9 | One record for every employee. | Employee record over footage |
| k10 | Visas, IDs and labour cards in one place, flagged before they expire. | Documents expiring, then a close-up of rows "Within 30 days" |
| k11 | Hiring runs stage by stage, against a signed-off budget. | Hiring board, then the hiring budget |

Candidate history and what each review found:

| Candidate | Result |
|---|---|
| 5 | Automatic checks green. Independent reviewer: not signed, 2 blockers (two transitions arrived as a shrinking inset) and 11 majors. Cold viewer: did not know it was about payroll until 18 s; a blank third of a second between two cards; a pay screen under a line about documents; cropped tables |
| 6 | Automatic checks green; held back by the author (cards cross-fading, a five-second static shot) |
| 7 | Independent reviewer: not signed, 0 blockers, 12 majors. Cold viewer: "not yet". Main points: the question "why is it this number?" was never answered; "flagged before they expire" over rows already expired; captions vanished as their last word landed; the figure built through "AED 933"; card crops through words; "Sample data" printed over cards; music 1.9 dB under the first sentence; music gone before the last words; cut sheets missed six transitions |
| 8 | All of the above addressed (answer table added, new documents capture, later captions, whole-figure reveal, clean crops, steady music section, end fade). Author's checks then failed three things: 7.6 % identical frames (limit 3 %) because the table and cards sat still; music only 2.6 dB under line one; one frame at 31.4 s where the renderer dropped the incoming shot |
| 9 | Table and cards now drift; music re-levelled (per line 8.4 to 12.8 dB under the voice); repair loop re-renders a flagged frame and its neighbour. Assembled and audited by the author only (sha256 `c1ef51e6…ae78a5`, 44.6 s, 1,337 frames). **Picture passes:** 30 fps, 2.9 % identical frames (limit 3 %, so marginal), 0 pops, 0 tiled frames. **Sound fails one item:** −14.0 LUFS and true peak −1.8 dBTP are right, but the entrance rule fails (rises of 14 to 16 dB within 100 ms at 0.85–0.9 s and 1.65 s). Cause: lowering the opening bed to get the music under line one left the first word arriving out of near-silence. **Not listened to (no transcript or tag run), not reviewed, not signed.** |

Open points on the opening that a reviewer will raise again unless decided:

1. **Small labels at 360 px wide.** Kickers and the "Sample data" line cannot be read at 360 px on a 16:9
   film. Proposal sent to the controller: test 16:9 at phone-landscape width (about 800 px) and keep 360 px for
   the 9:16 reels. Not yet ruled on.
2. **Word-timed lines quote the voice.** `copy-standard.md` now says a word-timed line over footage may quote
   the voice and a headline beside a product screen may not. The controller has not confirmed this.
3. **Three different men in nine seconds** (shots for k2 to k4). The retakes in section 6 give one consistent
   manager; swap them in (R05a, R05b, R05c) after checking the man matches across clips.
4. The two measures of music level disagree: the mix report's whole-file figure and the per-line figure. The
   per-line figure during speech is the one that matters; `audit9/per_line.txt` holds it.

## 4. Next steps, in order

1. Fix candidate 9's entrance: the bed must be loud enough to carry the first word in, and the music must
   still sit 8 dB under line one. Try `BED_UNDER` between 12 and 14 in `scripts/mix.py` with a slower rise of
   the voice's first 150 ms, re-mix (no picture render needed: mux the new mix on to the frames), and re-run
   `audit_audio.py` and the per-line measure until both pass. Then run every check in section 8, including
   `listen.py`, and write the results to `acceptance/main-film-opening.md` (the existing
   `main-film-opening-next.md` is out of date). The candidate file and its frames live in `/tmp/claude-0/media/`
   on the old machine only; on a fresh machine render again (section 8). Add slightly more drift to the answer
   table so identical frames fall clearly under 3 %.
2. Build cut sheets that cover each whole transition: frames cut−3 to cut+21 (two sheets per cut with
   `cutsheets.py`, centred on cut+3 and cut+15).
3. Commission a **fresh** independent reviewer and a cold viewer (briefs that worked are in section 9). Fix,
   repeat until signed. Only then give the controller the path.
4. Pull the 24 new clips (section 6), conform, inspect, and replace the weak footage in the opening.
5. Write the beat sheet for the rest of the bank film (every module a bank uses, each line with its screen,
   its transition and its sound) before rendering anything. Read each capture region at full size first
   (`kit/public/CAPTURES.md`).
6. Teach `scripts/mix.py` to take a sound from the CC0 library per cut; hear each in a mix before first use.
7. Reels: owned by the two reel sessions; see their branches when pushed.

## 5. What reviewers refused, as rules

- Incoming shot that scales up from an inset, or two cards cross-fading: use slides or opaque hand-overs.
- A caption that vanishes as its last word lands: the picture leads its line by 0.2 s, not 0.45 s.
- A figure that counts up through other values: show it whole.
- A question on screen not answered in the next shot.
- A line about catching things early over items already late; a voice naming things the screen does not show.
- A card crop through a word, a button or a row.
- The "Sample data" label printed over a card, or two labels at once.
- Music not ducked under the first sentence: measure per line.
- An effect within about 0.3 s before a line: it masked the line's first word in the final mix while the
  voice stem was clean. Transcribe the final mix.
- More than 3 % identical frames: graphics must always drift.
- Cut sheets that stop before the transition's body.
- Readable "paid", "pays on", a "Paid" step, or the Arabic language toggle inside a screenshot.
- The renderer drops a layer or tiles a frame now and then: always render as an image sequence, audit, and
  re-render the flagged frame **and its neighbour** as stills.

## 6. Inputs and where they live

| Input | Place | Note |
|---|---|---|
| Screen captures | `media/launch-film-v3/kit/public/cap` (2880 px PNG), `cap1x` (1440 px JPG) on `claude/wip-film-final` | Force-added past `.gitignore` at `03320d93`. Rules and barred files: `kit/public/CAPTURES.md`. Most `w8-*` and `v-*` files are **unchecked** |
| Capture recipe | `kit/public/CAPTURES.md` | App preview on port 4191 from the wave-8 checkout; Playwright, 1440 x 900, scale 2; `localStorage.opening="seen"`, `signedIn="<role>"` |
| Footage, first set | `media/footage/higgsfield/` on the film branch (22 clips used) | Conform with `kit/scripts/conform30.sh` into `kit/public/f30i` (git-ignored, about 240 MB) |
| Footage, 24 new clips | branch `claude/footage-retakes` (head `eb241c47a`) | Generated by the owner on 1 Dec: S01–S08, S04v, R02b, R05a/b/c, R09, R14a, R19, R24a, R27, R31a, R31b, V10b, V17, V27, V31a. `git fetch origin claude/footage-retakes && git checkout origin/claude/footage-retakes -- media/footage/higgsfield`. **Not yet looked at by anyone in the film sessions.** Screens S01–S08 must have the real app composited in |
| Sound effects | `docs/marketing/video/sfx/library/` | 29 CC0 files, per-file licence log and measurements; rebuilt by `media/launch-film-v3/scripts/sfx_library.py`. None heard in a mix yet |
| Music | `media/launch-film-v3/main210/music.py` | `MUSIC_OUT=<dir> MUSIC_WET=0.12 python3 music.py` writes the dry bed. Near-silent at 36–44 s and 108–140 s; steady 52–106 s: use offset 53.8 for short pieces |
| Sting (frozen) | `docs/marketing/video/out/logo/` | `MubinFlow_Sting_approved-v1_EnWide.mp4` sha256 `6c27afb0…302f05`; `…_EnTall.mp4` `2482fbfd…ffa90b`. Use unmodified, nothing over it, keep its own sound |
| Covers (frozen) | `docs/marketing/video/covers/`, captions in `posts/` | – |
| Fonts | `kit/public/IBMPlexSans-400/500/600.ttf` | In git; loaded by `kit/src/Root.tsx` |

Branches on the remote when this was written: `claude/wip-film-final` (this page's commit),
`claude/footage-retakes` `eb241c47a`, `claude/deal-kit` `7e4ef414d` (scene-ready list for screens:
`docs/sales/06-scene-ready-modules.md`). `claude/wip-film-reels-a` and `-b` were not yet pushed. GitHub now
answers pushes with the repository name `MubinFlow`; the old address still works.

## 7. Pronunciation

Owner, 1 Dec: **MUE-bin Flow**. In every voice script the line with the name carries a `say` field spelling it
"Mewbin Flow"; on screen it stays "MubinFlow". The Kokoro voice produces the phonemes `mjˈuːbɪn flˈoʊ` for
either spelling, so the field pins the reading. The speech recogniser writes it as "MooBinFlow" or "Mube &
Flow": that is its spelling. No one in these sessions can hear audio; the owner's ear is the real check.

## 8. A fresh machine: set-up and commands

```bash
# render kit (Remotion 4.0.300; Chrome at /usr/bin/google-chrome)
cd media/launch-film-v3/kit && npm install

# python for voice and checks
pip install kokoro-onnx faster-whisper pyloudnorm soundfile scipy numpy torch transformers
# voice model, about 340 MB, from the kokoro-onnx GitHub release "model-files-v1.0":
#   kokoro-v1.0.onnx and voices-v1.0.bin  ->  /tmp/claude-0/media/tts-models/

# footage at 30 fps
bash scripts/conform30.sh                      # -> public/f30i/<clip>.mp4

# voice: reads look2/script.json, writes look2/vo.json and /tmp/claude-0/media/look2/vo/vo_full.wav
cd .. && python3 -I scripts/tts90.py look2
cp /tmp/claude-0/media/look2/vo/vo_full.wav kit/public/main/vo_look2.wav

# music bed, then the mix (title, voice, out, effect times, music offset s, lead s)
MUSIC_OUT=/tmp/claude-0/media/main210/audio_dry MUSIC_WET=0.12 python3 main210/music.py
MUSIC_UNDER=13.5 BED_UNDER=20 NO_DEESS=1 MUSIC=/tmp/claude-0/media/main210/audio_dry/music.wav \
  python3 -I scripts/mix.py "Main film opening" /tmp/claude-0/media/look2/vo/vo_full.wav mix.wav look2/cuts.json 53.8 0

# picture: image sequence, audit, repair, encode with the finished mix
cd kit && MIX=/path/to/mix.wav CONC=3 bash scripts/renderseq.sh Look2 /path/to/out.mp4
#   add an audio fade at the end when muxing by hand:  -af "afade=t=out:st=<dur-0.6>:d=0.6"

# checks (run all, keep the outputs for the acceptance page)
cd .. 
python3 -I scripts/audit_video.py film.mp4 outdir            # fps, repeated frames, pops, tiled frames
VOICE_STEM=mix_voice.wav python3 -I scripts/audit_audio.py film.mp4
python3 -I scripts/voice_decay.py mix_voice.wav              # proves the voice is dry
VOICE_STEM=mix_voice.wav python3 scripts/listen.py film.mp4 outdir look2/script.json   # tags, stereo, transcript
python3 -I scripts/cutsheets.py film.mp4 outdir <cut frames...>
```

Known tool traps: `renderseq.sh` leaves old frames in its folder, so a shorter film picks up stale tail
frames (use a new folder per candidate); a partial `--frames=a-b` render names its files by absolute frame
number; `remotion still` is the repair tool; `--scale=2` overloads the renderer; never put blur or a clip-path
on a wrapper around 3D layers; a container restart kills background jobs but keeps files.

## 9. Review briefs that worked

Two agents per candidate, neither having seen an earlier one.

- **Independent reviewer:** told its job is to find defects, not approve; given the film, per-cut sheets, the
  author's check outputs as claims to spot-check, the checklist and the copy rules; asked for a findings table
  with severity and frame numbers, pass or fail per checklist item, and one line "SIGNED" or "NOT SIGNED"
  (sign only with no blocker and no major). Told what the owner has already accepted, so it is not re-reported.
- **Cold viewer:** a senior bank executive who knows nothing and reads no repository file; extracts three
  frames a second and a word-timed transcript; answers what they thought it was about at 6, 20 and 40 s, where
  the picture helped or contradicted, what looked like a mistake, what lowered trust, and whether they would
  show it to their board.

## 10. Blocked, or needing the owner

- **Higgsfield credits:** the owner decides after the trial. Sound-effect downloads from the paid catalogue
  are stopped (one download per film, never reusable); the CC0 library replaces it.
- **App wording:** several screens say "paid" and the top bar has the Arabic toggle, so the Home hero and the
  pay-run review screens cannot be shown until the app text changes and they are re-captured.
- **Rulings wanted from the controller:** points 1 and 2 in section 3.

## 11. What I would do first

1. Look at the 24 new clips. They can replace the three weakest shots in the opening, and S01–S08 put the
   product inside a scene, which the owner asked for.
2. Rebuild candidate 9 with them, run section 8, and send it to a fresh pair of reviewers.
3. Only after the opening is signed, write the beat sheet for the rest of the bank film. Seven rounds on 45
   seconds says the method is sound but the first pass is not: read every capture at full size, answer every
   question in the next shot, and measure sound per line before a reviewer does.
