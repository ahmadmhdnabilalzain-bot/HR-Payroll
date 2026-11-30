# Sound-effects library: method

Status on 30 Nov 2026: the method is fixed; the library of 20 to 30 sounds is still to be built (the opening
uses two synthesised sounds). Build it in `docs/marketing/video/sfx/` before the full bank film is mixed.

- **Families.** Soft air swells; low sub swells; glass or interface taps at low level; number-counter ticks;
  paper or card slides; light shimmers; riser and resolve pairs; three music-bed entrances.
- **Sources.** A sound-effect service the owner has an account with (search, preview, download, generate),
  with the licence of every sound logged; synthesis for sounds with no good match.
- **Every sound, before it is used:** trimmed; 5 to 15 ms cosine edges; attack of at least 20 ms for anything
  that plays under a voice (a swell of 0.3 s for the loudest); nothing above about 10 kHz unless it is a
  deliberate shimmer; tails under 0.4 s; peak-limited; levelled to a reference; a spectrogram saved and read.
- **Catalogue** (`sfx/catalogue.md`): name, family, purpose, duration, attack, level, source, licence, file.
- **Use.** The beat sheet names one library sound per cut that has one. Under 0.5 events a second. The same few
  sounds recur so the film sounds like one system. Loud sounds go in voice gaps and on cuts, never on a word.
- **Check.** `audit_audio.py` on the effects stem alone: 0 sample steps, no rise over 10 dB in 100 ms.
