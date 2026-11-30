# Reference study: Oracle, SAP, Odoo launch films

Owner brief: understand the transitions, effects, motion graphics, quality and animation of three launch films, without copying them. The files are in `/tmp/claude-0/media/refs/` (not part of the repo; not to be deleted). Nothing from them (footage, text, music, voice, logos) is reused.

| document | contents |
|---|---|
| `SHOT-TABLES.md` | every shot of every film (start, end, length, how it begins), counts, reconciliation with the earlier detector counts |
| `TRANSITIONS.md` | catalogue of boundary transitions and in-shot effects with frames, easing family, parameters, how to build it, and the mapping to the kit components |
| `TYPE-MOTION.md` | type size and margins, word reveal modes and timing, the underline system, hold time against reading speed, lower thirds, counters |
| `CAMERA-AND-UI.md` | camera pushes (tracked), cursor and click animation, device frames, depth, colour, shot-length histograms |
| `SOUND.md` | loudness, voice or no voice, cut-to-beat alignment against a null, silence and drop-outs, ducking proxy |
| `COPY.md` | full on-screen text per film with timestamps, how each film writes, and the MubinFlow copy playbook |
| `evidence/` | key native-fps strips and crops (small JPEGs). They contain frames of the reference films, including faces and name plates; COPY.md redacts the names, the images do not. Study use only. |
| `tools/` | the scripts and small result files behind every number (`cuts_final.py` is the reviewed boundary list) |

## Method in one paragraph

Frames were decoded at native fps (Oracle 30, SAP 23.976, Odoo 25). Candidates came from ffmpeg `scene` at five thresholds, luma and histogram difference with a local-median spike test, a +/-6 frame span difference for soft transitions, and a gradient-structure signature; events closer than 14 frames were merged. **For every cluster a strip from 10 frames before to 10 after was rendered and looked at**; the clusters that had to be strided were re-viewed at native fps; a second pass looked at the first, middle and last frame of every resulting shot to catch missed boundaries. Moves were then measured by tracking (phase correlation for whips and slides, a brute-force log-scale search for zooms, Lucas-Kanade plus RANSAC for camera pushes, edge tracking for wipes, mean luma for flashes and dips). Audio was analysed with librosa and ebur128; speech presence with a local Whisper small.en on 4 s windows.

## Confidence legend

`[H]` read at native fps and the number is a direct count or a clean fit. `[M]` clear, but the number comes from a short or noisy series. `[L]` inferred, eyeballed, or the data does not constrain the answer.

## What I could not determine

- **The animators' curves.** A 5 to 11 sample series cannot fix a four-parameter cubic-bezier; the optimiser pinned to its search bounds on several fits. The catalogue names the easing *family* and offers a named curve only where the family is unambiguous. No spring parameters: no series overshot.
- **Audio by ear.** No timbre, mix balance, SFX character, reverb. Ducking depth is a proxy from band energy, not a stem measurement. SAP's speech is a machine transcript, unverified.
- **Cut-to-beat sync for SAP and Odoo** is not distinguishable from chance with these samples (p 0.42 and 0.12); Oracle is clearly beat-locked (p < 0.001). Whether SAP or Odoo placed a few individual hits on beats cannot be resolved at this frame and hop resolution.
- **Parallax layers.** No evidence found, but under 0.5 px per frame of layer drift would not show in my fits.
- **Text timing across the whole of Oracle.** Word-by-word timing was measured on five sentences (crop strips), not all 28 cards; the cadence differs between sentences, so the 2.3 frame stagger is a sample, not a rule.
- **Exact fonts and brand colours** (not studied; not needed).
- **Cap height at full resolution for SAP and Odoo type.** Measured on Oracle only (7.9 % of frame height tallest glyph).
- **Kit gaps:** no zoom-to-target component (A12); `rise`, `mask`, `scale` text modes and the `tracking` prop are kit choices the references do not use.
- Odoo's UI shots longer than 6 s hide in-shot changes that were not catalogued one by one (the 17.9 s website-builder shot has about eight UI state changes; they are summarised, not tabulated).
