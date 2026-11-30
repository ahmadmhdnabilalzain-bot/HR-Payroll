# Audio: what made the pops, what was changed, and the numbers

30 Nov 2026. The owner heard pops and glitches in the main film v2 and in the 36 s look. This page records the
audit, the causes found stem by stem, the fixes, and the loudness of each mix. No render is sent without an
entry here.

## The audit

`media/launch-film-v3/scripts/audit_audio.py` reads any wav, m4a or mp4 and reports: sample steps (a jump
between two samples over 0.05 of full scale and over 60 times the local median step: an unfaded edit),
high-frequency bursts (5 ms frames whose energy above 5 kHz is over 40 times the local baseline: a click or a
hard attack), level steps (over 18 dB between two 10 ms frames: an unramped gain change or hard start),
integrated and short-term loudness and true peak. It is run on every stem and on the final muxed file.

## Causes, by stem (before)

| Stem | Sample steps | HF bursts | Level steps | Cause |
|---|---|---|---|---|
| Music (187 s) | 1, at 14.800 s | 18 | 2 | Sounds were added to the music with no fade at their edges; one landed mid-cycle at 14.8 s |
| Effects for v2 (187 s) | 0 | 29 | 21 | Hits with a hard attack and a noise click on the front; ticks on every label |
| Voice | 0 at line edges after the fix; see note | about 1 a second | at every line start and end | Each spoken line was cut in and out with no fade |
| Delivered look, 36 s | 1 | 52 | 1 | The sum of the above |

## What was changed

1. **Every sound has edges.** Each voice line fades in over 10 ms and out over 25 ms. Every sound added to the
   music enters and leaves over 6 ms. After this the music stem has 0 sample steps and 0 bursts.
2. **Effects redesigned as a small system.** Two sounds only: a soft movement of air (attack shaped over about
   150 ms, nothing above 9 kHz) and a low, rounded hit (18 ms attack, no click). They are used on the strongest
   cuts only, not at every transition, and are moved into the nearest gap in the voice; where no gap exists they
   play at a third of the level. The ticks are gone.
3. **Gain is always ramped.** The music dips under each effect over 30 ms and returns over 200 ms. The voice is
   never ducked.
4. **Voice.** A de-esser holds back the hardest consonants (up to 12 dB above 4.5 kHz, 12 ms smoothing).
5. **Master.** Stems are summed at 48 kHz in floating point, limited by a look-ahead true-peak limiter (not a
   clip), dithered once, written as a 24-bit PCM master and muxed as AAC at 256 kbit/s. The audit is run again
   on the muxed file.

Note on the voice: after the fades, the audit still counts about one high-frequency event a second inside the
voice stem. I inspected the samples at the flagged times: they are consonants in ordinary speech (t, s, p after a
pause), not edits. They are reported, not hidden; they are the reason the burst figure for a mix is never zero.
The effects and music stems are the ones held to the target of under 0.5 events a second.

## The approved logo sting

Its own sound is unchanged. It is only level-matched when it closes a film.

## Loudness and audit, per file

Target: effect hits about 4 dB above the voice, music 8 to 10 dB under it, mix -14 LUFS integrated, true peak
at or below -1 dBTP. The owner's figure of -18 LUFS short-term for the voice cannot hold together with a -14
LUFS mix in which the voice is the main content; the relationships between the stems are kept and the whole is
set to -14, which puts the voice near -13 short-term.

### Main film look 3 (0 to 38 s)

Mix file `mix.wav`, 40.0 s. Effects placed clear of words: 2 of 6 (the rest are played at reduced level).

| Stem | Integrated LUFS | Max short-term LUFS | True peak dBTP |
|---|---|---|---|
| Voice | -14.4 | -13.0 | 2.8 |
| Effects | -22.3 | -17.7 | -5.8 |
| Music (after ducking) | -23.4 | -21.2 | -10.5 |
| Mix (delivered) | -14.0 | -12.7 | -1.2 |

Effect hits at their loudest 0.4 s: -9.0 LUFS-like against voice short-term -13.0 (target +4). Music is 8.9 dB under the voice (target 8 to 10).

Audit of the stems of this mix: effects 0 sample steps, 4 events (0.10 a second, the four effects themselves);
music 0 sample steps, 0 bursts; voice as noted above. The audit of the muxed file is added when the picture
render is finished.

### Main film look 3 (0 to 40 s)

Mix file `mix.wav`, 40.7 s. Effects placed clear of words: 2 of 6 (the rest are played at reduced level).

| Stem | Integrated LUFS | Max short-term LUFS | True peak dBTP |
|---|---|---|---|
| Voice | -14.6 | -12.8 | 4.1 |
| Effects | -22.4 | -18.4 | -5.6 |
| Music (after ducking) | -22.2 | -16.4 | -6.9 |
| Mix (delivered) | -14.0 | -12.5 | -2.0 |

Effect hits at their loudest 0.4 s: -8.8 LUFS-like against voice short-term -12.8 (target +4). Music is 7.7 dB under the voice (target 8 to 10).


Audit of the muxed file (AAC 256 kbit/s), `out/MubinFlow_Main_look3_0-40s_30fps.mp4`: 0 sample steps; entrance rule PASS (no rise over 10 dB within 100 ms in the first 3 s); -14.0 LUFS integrated, maximum short-term -12.5, true peak -1.8 dBTP; 38 high-frequency events, all inside the voice (effects stem 4, music stem 0). Picture audit: 30 fps, 1221 frames, 2.6 % repeated, 0 pops.

How the opening was changed: the film now has 0.7 s of designed entrance before the first word. A low tone with a little air rises evenly in level from silence, the music fades in under it over 1.6 s, the voice enters 1.8 dB under its level and reaches it by 4.5 s, and a short quiet room keeps pauses from falling to silence. There is no hit in the first seven seconds.

## Listening report: MubinFlow_Main_look3_0-40s_30fps.mp4

Spectrogram and waveform of the first 5 s: listening/MubinFlow_Main_look3_0-40s_30fps_first5s.png

| Second | Top tags | Unwanted-sound tags above 0.10 |
|---|---|---|
| 0 to 2 | Speech 0.71, Music 0.41, Ding-dong 0.07, Ding 0.05 | none |
| 1 to 3 | Speech 0.51, Music 0.44, Male speech, man speaking 0.04, Sound effect 0.02 | none |
| 2 to 4 | Speech 0.52, Music 0.25, Sound effect 0.04, Synthesizer 0.02 | none |
| 3 to 5 | Speech 0.57, Music 0.37, Sound effect 0.05, Electronic music 0.03 | none |
| 4 to 6 | Speech 0.61, Music 0.52, Male speech, man speaking 0.06, Musical instrument 0.05 | none |

Unwanted-sound tags over the whole file (highest score, at second): none above 0.10

Transcript: Every month, your organization makes a promise to its people. Every name, every figure, checked before it is sent. Behind that promise sit hours, leave, visas, bank details, loans, and sign offs. Each held in a different place. And one question takes days to answer. Why is it this number? MooBinFlow answers it. One platform for your people, your payroll, your finance, and your controls. One record for every employee. Finance documents and visas in one place flagged before they expire. Hiring runs stage by stage against a signed off budget.

Words in the script: 89; heard: 91; match 93 %. Script words not heard: ['contracts', 'mubinflow', 'organisation', 'signedoff', 'signoffs']

Reading of the spectrogram (first 5 s): a steady low band from the first frame that brightens gradually; speech formants begin near 1.0 s; no vertical broadband line at the start; one faint narrow line near 3.2 s, at a consonant. Transcript note: the recogniser heard "Finance documents" where the script says "Contracts, documents"; the other differences are spelling (organisation, sign-offs, the product name). The word "Contracts" is to be checked by a person's ear.

## The echo on look 3, and look 4 with a dry voice (30 Nov, 22:45 UTC)

The owner heard look 3 as "off, as if there is an echo". That was real and it was mine: to pass the entrance
rule I had added a short room (a 0.28 s reverb at -13 dB) to the voice, with the two channels of that room
offset by 2 ms, and the lead-in bed's two channels offset by 4 ms. Both are removed. The voice is now dry, mono
and identical in both channels; the bed is mono; the music keeps its own mild stereo. The entrance rule still
passes without the room, because the voice enters 1.8 dB under its level over the bed.

| Measure | Look 3 (with the room) | Look 4 (dry voice) |
|---|---|---|
| Left/right correlation | 0.744 | 0.965 |
| Voice stem against the mix: main peak | lag 0.0 ms | lag 0.0 ms |
| Largest other peak between 5 and 500 ms | 0.13 | 0.11 |
| Sound tags Echo, Reverberation, Inside small room (any 2 s window above 0.10) | none | none |
| Unwanted-sound tags (click, pop, thump, burst) | none | none |
| Integrated loudness, true peak | -14.0 LUFS, -1.8 dBTP | -14.0 LUFS, -1.7 dBTP |
| Sample steps | 0 | 1, at 9.4 s (a consonant in the voice; samples inspected) |
| Entrance rule | pass | pass |

What the numbers do not settle: the tagger did not flag the room in look 3 either, so it is not a sensitive
judge of a short reverb; the left/right correlation is the measure that moved. The voice is a synthetic voice
(Kokoro, am_fenrir); if look 4 still sounds roomy to the owner, the remaining cause is the voice itself, and
the remedy is a different voice or a recorded one, not more processing. The de-esser is still in; it can be
bypassed for comparison if he asks.

Delivered: `out/MubinFlow_Main_look4_0-40s_30fps_dry-voice.mp4` (look 3 removed).
