---
name: mubinflow-film-qa
description: Standard, mistakes log, acceptance checklist and audit scripts for MubinFlow marketing films (the bank film, the platform overview, the six reels, the logo sting, covers). Use before planning, cutting, mixing, rendering or sharing any MubinFlow video, and whenever a render "looks or sounds off": it tells you what the owner has already decided, which faults have already been made and how to detect each by script, and what must be green before a file leaves the session.
---

# MubinFlow film QA

A film is not finished when it renders. It is finished when every line of the acceptance checklist is PASS,
a reviewer who did not make it has read the frames around every cut and the listening report, and the
controller's own detectors are clean. Until then nothing is shared with the owner. Read this page first; open
the references only when you reach that step.

## 1. The standard (decided by the owner; do not reopen)

- **What it is.** A marketing film for owners, executives and managers. Story-led. Never a dashboard tour.
  The product appears inside the scenes: real screens as planes in the room or on a device, each with demo data.
- **Picture.** 30 frames a second, true. Footage shot at 24 is conformed by optical flow at normal speed, never
  sped up. Shots average 3.0 to 3.8 s. A shot that carries a screen holds its readable state at least 1.2 s.
  Transitions run 16 to 20 frames, eased. Vary them: no type more than twice in a film, never twice in a row.
  One caption on screen at a time. Every screen plane stays inside a 5 % safe margin. No line textures.
- **Voice.** Continuous from first second to last, 140 to 150 words a minute, no gap over 0.5 s. Dry, mono,
  centred. Copy to `references/copy-standard.md`.
- **Sound.** A designed entrance (a soft bed rises before the first word). Few effects, soft attacks, on the
  strongest cuts only, in voice gaps. Mix at -14 LUFS integrated, true peak at or below -1 dBTP, music 8 to 10
  dB under the voice.
- **Limits that never move.** English only, and no mention of any other language, when the owner says so.
  No price, no promised date, no claim of compliance, certification or acceptance by any authority or bank.
  Decisions are "sign off, book, decline", never the word that sign-off replaces. Nobody is "paid" by the
  product; the salary file "is sent", "where your bank's channel is connected". Figures exactly as the product
  shows them. Fictional data only, labelled. Only screens that are built and filled.
- **Approved assets are frozen.** The logo sting and the covers are used exactly as approved (section 5).

## 2. Workflow

1. Beat sheet first: every beat's voice line, feature, footage subject, transition and sound, in the repo
   before any render.
2. Voice, then picture timed to the words, then the mix (`scripts/mix.py`).
3. Render with `scripts/renderseq.sh` (image sequence, audit, automatic re-render of flagged frames, encode).
   Use `SCALE=2` for the final so plane edges are clean.
4. Run every command in `references/acceptance-checklist.md`. Write `acceptance/<file>.md` with the evidence.
5. Give the cut sheets and the listening report to a reviewer agent that did not make the film. Fix what it
   finds. Repeat until it signs.
6. Tell the controller the path. The controller runs its own detectors. Only the controller sends to the owner.
7. One film at a time: the bank film, then the overview, then each reel.

## 3. The scripts (in `scripts/`)

| Script | What it proves |
|---|---|
| `audit_video.py <video> [outdir]` | Frame rate; repeated frames; pops (an excursion of 1 to 4 frames); tiled frames (the same picture repeated in halves or thirds) |
| `cutsheets.py <video> <outdir> <cut frames...>` | A sheet of frames cut-6 to cut+6 for every cut, to be read as images |
| `renderseq.sh <Comp> <out.mp4> [crf]` | Renders a sequence, audits it, re-renders flagged frames alone, encodes. `SCALE=2`, `MIX=<master.wav>`, `CONC=n` |
| `mix.py <name> <vo.wav> <out.wav> <cuts.json> [music offset] [lead]` | The mix to the levels above, with entrance, ducking, look-ahead true-peak limiter, dither; writes stems and a report |
| `audit_audio.py <file...>` (`VOICE_STEM=<wav>`) | Sample steps, high-frequency bursts, level rises over 10 dB in 100 ms, all separated into "in speech" and "outside speech"; loudness; true peak; entrance rule |
| `voice_decay.py <voice stem> <files...>` | Is the voice dry: the fall in level 100 ms after speech stops (dry: over 30 dB; a room: under 30) |
| `listen.py <file> <outdir> [script.json]` (`VOICE_STEM=<wav>`) | Spectrogram of the first 5 s; AudioSet tags per window; left/right correlation; a second copy of the voice; transcript against the script |

Needs: ffmpeg, Python with numpy, scipy, soundfile, pyloudnorm, Pillow; for `listen.py` also torch,
transformers (model `MIT/ast-finetuned-audioset-10-10-0.4593`) and faster-whisper.

## 4. Mistakes already made (read `references/mistakes-log.md` before you repeat one)

Sound: pops from unfaded edits; a hard-attack noise effect on every cut; no entrance (a 58 dB jump in the
first tenth of a second); an echo from a room and channel offsets added to the voice. Picture: the headless
renderer tiling a frame, dropping a blended layer, dropping text that carries an idle filter; held frames;
24-frame footage; sped-up footage; a plane leaving the frame; two captions at once; line banding; a label
detached from its figure. Process: rebuilding a logo the owner had approved; acting on an instruction that a
later approval had cancelled; sharing a file before a cold review; an audit that could not see the fault the
owner saw.

## 5. Working with the owner (`references/working-with-the-owner.md`)

Freeze what he approves, by checksum. An approval cancels every earlier instruction that contradicts it,
including a critic's. Never share to find out. Fewer, complete films. Say plainly what a machine check cannot
prove and what needs his ear or eye.

## 6. Sound effects (`references/sfx-library-method.md`)

A small catalogued library used consistently, not a new noise for each cut; every sound edge-faded, levelled,
previewed as a spectrogram, with its source and licence logged.

## Brand pronunciation (owner decision, 1 Dec 2026)

The name is said **MUE-bin Flow**: first syllable as in "mew", then "bin", then "flow". On screen it is always
written "MubinFlow". In every voice script give the line a `say` field with the name spelled "Mewbin Flow"
(`scripts/tts90.py` speaks `say` and times against `text`). Measured with the Kokoro voice: both spellings
produce the phonemes `mjˈuːbɪn flˈoʊ`, so the `say` field pins the reading rather than changing it. Do not use
"Myoobin" (read as "my-oo-bin") or "Mew-bin" (stresses both syllables). The speech recogniser writes the name
as "Mubinflow", "MooBinFlow" or "Move and flow"; that is its spelling, not the voice. The check is the phoneme
string, printed with `Kokoro(...).tokenizer.phonemize(line, "en-us")`, plus a listen.
