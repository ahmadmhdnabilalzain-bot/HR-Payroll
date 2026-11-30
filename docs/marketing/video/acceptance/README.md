# Acceptance: nothing is shared until every line is green

Owner's order, 30 Nov 2026: no video, reel, sting, cover or audio file is shared again unless we are certain it
is right. Each file has its own page here, `<file>.md`, copied from the list below, with the evidence beside
each line. A file's path is sent to the controller only when every line is PASS, a reviewer who did not make
the file has read the per-cut sheets and the listening report and signed, and the page is committed. The
controller then runs its own detectors; nothing goes to the owner unless those are clean too. Films are
finished one at a time: the bank film, then the overview, then the six reels.

## Picture

| # | Check | How it is proved |
|---|---|---|
| P1 | 30 frames a second | `ffprobe` |
| P2 | Repeated frames under 3 % (a held end card is exempt) | `audit_video.py` |
| P3 | No pops: no excursion of 1 to 4 frames | `audit_video.py` |
| P4 | No tiled or duplicated region in any frame | duplicate-region detector in `audit_video.py` |
| P5 | Every cut looked at: frames cut-6 to cut+6 on a sheet, read by a reviewer who is not the author | `cutsheets.py`, reviewer's signature |
| P6 | No screen plane outside the 5 % safe margin, unless a fly-by that completes within 8 frames | reviewer, on the cut sheets |
| P7 | One caption at a time | reviewer, on the cut sheets |
| P8 | No banding or line texture; plane edges clean | reviewer |
| P9 | Text legible at phone size (frame read at 360 px wide) | reviewer |
| P10 | Every screen shown is filled with demo data and its figures tie | capture log against the Deal Kit's scene-ready list |
| P11 | No Arabic; no banned wording (never "approved", no price, date, compliance claim, "paid on time") | text search of sources and transcript |
| P12 | Sting and covers exactly as approved | file hash or end-frame comparison |

## Sound

| # | Check | How it is proved |
|---|---|---|
| A1 | Voice dry, mono, centred: no room, no widener | `mix.py` chain as written; left/right correlation of the voice stem 1.00 |
| A2 | No echo or reverberation: tag scores low, no delayed copy | `listen.py`: tags, voice-against-mix cross-correlation |
| A3 | 0 sample steps outside speech | `audit_audio.py` on every stem and on the muxed file |
| A4 | No level rise over 10 dB within 100 ms anywhere (speech onsets after a pause are listed and checked against the voice stem) | `audit_audio.py` |
| A5 | -14 LUFS integrated; true peak at or below -1 dBTP, on the muxed file | `audit_audio.py` |
| A6 | Voice at least 8 dB above music; effects never on a word at full level | `mix.py` report |
| A7 | Transcript matches the script on every key word | `listen.py` |
| A8 | Designed entrance: no hard onset in the first 3 s | `audit_audio.py` entrance rule; spectrogram read |

## Sign-off

Author's checks complete · reviewer (not the author) has read every cut sheet and the listening report · cold
viewer has watched the frames and marked where they would stop · controller's detectors clean.
