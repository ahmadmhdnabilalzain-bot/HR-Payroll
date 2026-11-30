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
