# Sound-effects library: catalogue

1 Dec 2026. Owner decision the same day: the default library is **free for commercial use (CC0) and committed
to the repository**. The paid catalogue reached through the Higgsfield account becomes an optional extra for a
single film.

## The library: `docs/marketing/video/sfx/library/` (29 sounds, 1.6 MB)

| Family | Count | Files |
|---|---|---|
| Soft air (cuts, arrivals, swaps) | 8 | `air-01` to `air-07`, `ui-07-open` |
| Low (figure, logo, section, end card) | 4 | `low-01` to `low-03`, `ui-08-bong` |
| Risers (into a logo, reveal or section) | 3 | `rise-01` to `rise-03` |
| Taps and interface sounds | 12 | `tap-01` to `tap-04`, `ui-01` to `ui-06`, `ui-09`, `ui-10` |
| Counter ticks | 2 | `tick-01`, `tick-02` |

- **Licence:** every file is CC0 1.0. `library/LICENCES.md` gives, per file: author, source address, licence,
  date checked and the sha256 of the source file and of the library file.
- **How the licence was confirmed:** Kenney packs come with the pack's own licence file (kept in the folder).
  For every Freesound sound, the sound's own Freesound page was opened and shows CC0 and no other licence; the
  list in the repository they were taken from was treated as a claim, not as proof.
- **Measurements:** `library/measurements.md` (length, attack, spectral centre, share above 10 kHz, largest
  sample step, whether it may sit under a voice).
- **Rebuild:** `media/launch-film-v3/scripts/sfx_library.py` holds the full recipe and the source table.
- **Not included, and why:** Kenney "Digital Audio" sounds (the pack's own licence file was not in a source we
  could reach); kenney.nl itself (the site refuses automated download); `kapishdima/soundcn` and
  `romainsimon/uisfx` (licence files not yet read); Sony Woosh (non-commercial).
- **Still open:** 17 of the 29 have attacks under 20 ms (taps and ticks are short by nature). They are allowed
  only 15 dB or more under the voice and in a voice gap. Every sound still has to be heard in a real mix and
  pass the separate reviewer before its first use; a licence settles the right to use it, not its quality.
- **Gap:** no music-bed entrances and only two ticks. The three synthesised sounds in section 3 cover the
  entrance for now.

## Optional extra: the paid catalogue (Epidemic Sound through Higgsfield)

Its terms, as the download tool states them: one download covers one track in one video; a file may not be
reused in another video. So none of its audio is ever committed, and a film that uses one fetches its own
download at mix time and lists the id on its acceptance page. No download has been made; the table in
section 2 is from previews, kept as a reference list only.

## 1. Rules every sound must pass before use

| Rule | Limit |
|---|---|
| Attack (10 % to peak) for anything under a voice | at least 20 ms; 200 ms or more for the loudest |
| Energy above 10 kHz | under 2 %, unless the sound is a deliberate shimmer |
| Tail after the peak | under 0.4 s after trimming, faded with a 5 to 15 ms cosine edge |
| Placement | in a voice gap or on a cut, never on the first word of a line |
| Density | under 0.5 events a second |
| Check | `audit_audio.py` on the effects stem: 0 sample steps, no rise over 10 dB in 100 ms |

Lesson recorded on 1 Dec: a transition sound placed 0.3 s before a line masked the line's first word in the
finished mix (the speech recogniser heard "These contracts" for "Documents, contracts"). The voice stem was
clean. A sound is therefore never placed within 0.5 s before a line that follows a gap shorter than 0.6 s.

## 2. Paid catalogue, auditioned from previews (reference only)

Measured from the preview: length of the main event, attack, spectral centre, share of energy above 10 kHz.

| Name | Family | Catalogue title | Id (epidemic_sound:) | Event | Attack | Centre | >10 kHz | Verdict |
|---|---|---|---|---|---|---|---|---|
| air-short | Soft air swell | Designed, Whoosh, Soft Airy | 073cf199-3d1b-4a67-9128-a5abd13870ff | 0.60 s | 226 ms | 704 Hz | 0.4 % | Use: default cut sound |
| air-slow | Soft air swell | Swooshes, Whoosh, Soft, Clean | f8576ec3-e1ec-4d36-992e-06f8e5574837 | 1.79 s | 679 ms | 319 Hz | 0 % | Use: long transitions, trim to 0.9 s |
| air-soft-hit | Soft air swell | Swooshes, Whoosh, Soft Hit, Short | e1c4c3b0-fdd4-47c3-8339-8ddc787e8176 | 0.77 s | 210 ms | 223 Hz | 0 % | Use: card arrivals |
| air-wind | Soft air swell | Swooshes, Whoosh, Organic, Wind, Soft, Short | 808aa0f8-ba58-4c89-8cf3-edb2ab33adba | 0.73 s (4 takes) | 164 ms | 185 Hz | 0 % | Use: four variations for repeats |
| air-crisp | Soft air swell | Swooshes, Whoosh, Airy, Clean, Short, Light, Crisp | 89724499-5922-4782-883c-918c941346fb | 2.75 s | 1,816 ms | 804 Hz | 0.4 % | Reserve: too long for a cut |
| air-classic | Soft air swell | Swooshes, Whoosh, Classic, Airy | 8a438d3a-c2d2-46ce-b9ed-e7696176fcbb | 1.89 s | 674 ms | 114 Hz | 0 % | Reject: peaks above full scale, mostly rumble |
| low-soft | Low sub swell | Designed, Boom, Low Hit | 6d82b75c-2d2f-40b3-9e1b-4d822c1173d5 | 1.86 s | 231 ms | 57 Hz | 0 % | Use: the figure and the logo |
| low-distant-1 | Low sub swell | Designed, Boom, Bass, Boom, Low, Distant 01 | 02caa2ac-4f9d-47df-8fce-77d4f8f0389c | 1.21 s | 76 ms | 56 Hz | 0 % | Use: section changes |
| low-distant-2 | Low sub swell | Designed, Boom, Bass, Boom, Low, Distant 02 | e618c885-981a-4516-ba89-c3a61f29e9b1 | 3.07 s | 118 ms | 47 Hz | 0 % | Use: end card, trim to 1.5 s |
| low-sustain | Low sub swell | Designed, Boom, Bass, Boom, Low, Short Sustain | 81aabc76-1757-4b6e-9b12-13f86f41a57c | 2.08 s | 13 ms | 39 Hz | 0 % | Reject: attack under 20 ms |
| low-thump | Low sub swell | Designed, Boom, Bass, Boom, Low, Thump | 8b884170-f07c-4bc7-96a5-c03b7e7286b5 | 2.84 s | 21 ms | 34 Hz | 0 % | Reserve: borderline attack, needs a 60 ms fade-in |
| tap-glass | Interface tap | User Interface, Click, Pops, Glass, UI, Pops | 9da883ac-6b03-4df0-b8e6-cd85c7c926a5 | 0.05 s (2 takes) | 10 ms | 708 Hz | 0 % | Use at low level only (18 dB under voice), never under a word |
| tap-wood | Interface tap | User Interface, Click, Button, Short, Soft, Click, Mid, Dry, Woody | 844f57e0-db47-4ea9-b712-8757b37ef151 | 0.28 s (2 takes) | 11 ms | 1,228 Hz | 0 % | Use at low level only |
| tap-chord | Interface tap | User Interface, Click, Button, Short, Soft, Low, Chord, One Hit | fd14f31c-df87-48f5-8a33-579df5abd66a | 0.22 s | 16 ms | 259 Hz | 0 % | Use: sign-off moments |
| tap-glass-clean | Interface tap | User Interface, Click, Software, Interface, Pop Up, Notification, Glass, Clean | 7ba8a330-8c24-42e1-bf4a-d98d5ed33002 | 0.35 s (4 takes) | 10 ms | 1,989 Hz | 1 % | Reserve: reads as a phone notification |
| slide-envelope | Paper or card slide | Paper, Friction, Envelope, Slide | a5da9fbb-5b96-4968-8ac5-f7c76c9dfc0a | 0.75 s | 328 ms | 6,562 Hz | 14 % | Use with a 9 kHz low-pass: card swaps |
| slide-sheet | Paper or card slide | Paper, Friction, Sheet, Laminated, Slide On Wooden Table | 6a2298cb-c05a-44c7-9bc2-8759eba61d89 | 0.65 s | 184 ms | 6,192 Hz | 15 % | Use with a 9 kHz low-pass |
| shimmer-glass | Light shimmer | Glass, Tonal, Glass Shimmering Transition 02 | 79f0d03d-39e8-43ab-a4ac-7eef4b7d229f | 6.29 s | 656 ms | 8,363 Hz | 7.5 % | Use: end card only, trimmed to 2 s |
| shimmer-light | Light shimmer | Games, Video, Transition Metallic, Very Light Shimmer | 363dab43-5692-4646-b17a-9aac1ec7a176 | 1.84 s | 26 ms | 8,609 Hz | 68 % | Reject: almost all above 10 kHz |
| tick-data | Counter tick | User Interface, Data, Ticks, Text, Loop | 78912b61-8d4a-4fd4-a972-5234d7f774d6 | 7.26 s | – | 19,800 Hz | 99 % | Reject: inaudible on phones, harsh elsewhere |
| tick-counter | Counter tick | Mechanical, Relay, Medium, Ramp Up, Number Counter 04 | 8f704576-f82f-402f-adb1-a64cc808ba02 | 3.67 s | – | 7,863 Hz | 27 % | Reject: mechanical, 27 % above 10 kHz |

Usable now: 13 (air-short, air-slow, air-soft-hit, air-wind, low-soft, low-distant-1, low-distant-2, tap-glass,
tap-wood, tap-chord, slide-envelope, slide-sheet, shimmer-glass). The sting keeps its own approved sound and
uses none of these.

## 3. Synthesised sounds (ours, generated by `scripts/mix.py`)

| Name | Family | What it is | Length | Attack | Used |
|---|---|---|---|---|---|
| syn-whoosh | Soft air swell | Band-limited noise, 300 Hz to 9 kHz, sine-squared envelope | 0.36 s | 150 ms | Opening: three cuts |
| syn-swell | Low sub swell | Low tone swell placed 0.24 s early | 0.75 s | 300 ms | Opening: the figure and the logo |
| syn-entrance | Music-bed entrance | Three low tones and filtered air rising evenly in decibels | 5.0 s | 700 ms | Opening: first second |

## 4. Still to do

1. Teach `scripts/mix.py` to take a library sound name per cut from the beat sheet, apply its level rule and
   write the names used into the mix report.
2. Hear each sound in a real mix against the voice before its first use.
3. Two more music-bed entrances and a third tick, from a CC0 source or synthesised.
