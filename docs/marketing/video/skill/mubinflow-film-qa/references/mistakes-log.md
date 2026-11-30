# Mistakes log: cause, symptom, detector, fix

Each of these happened on the MubinFlow films in November 2026. The detector is the script that now catches it.

## Sound

| Mistake | Cause | What the owner heard | Detector | Fix |
|---|---|---|---|---|
| Pops | Sounds added to the music with no fade at their edges (one landed mid-cycle at 14.8 s); every voice line cut in and out hard | "Many pops and glitches" | `audit_audio.py`: sample steps, level steps, per stem | 6 ms cosine edges on every sound added to a bus; 10 ms in and 25 ms out on every voice line |
| Noise on every cut | A synthesised hit with a click on its front, and a tick on every label, at every transition (about 1.4 events a second) | Clicks | `audit_audio.py`: high-frequency bursts outside speech | Two soft sounds only (air movement, low swell), on the strongest cuts, under 0.5 events a second, moved into voice gaps |
| No entrance | Voice, music and effects all started in the first 100 ms (a 58 dB jump) | "A pop or sudden loud noise" at the start | `audit_audio.py` entrance rule; spectrogram of the first 5 s | 0.7 s lead-in: a bed rising evenly in decibels, music fading in, voice 1.8 dB under its level for 3 s, no hit in the first seconds |
| Fast rises | Hits with an 18 ms attack | Thumps | `audit_audio.py`: rises over 10 dB in 100 ms outside speech | Hits become swells with a 0.3 s attack |
| Echo | A 0.28 s room at -13 dB added to the voice to fill pauses, its channels offset by 2 ms; the bed's channels offset by 4 ms | "Off, as if there is an echo", through the whole film | `voice_decay.py` (fall after speech stops: 24 dB with the room, 83 dB dry); left/right correlation (0.74 against 0.97) | Never process the voice for space. Voice dry, mono, identical in both channels. Fill pauses with the music bed, not reverb |
| A tagger trusted too far | The AudioSet tagger gave no Echo tag on the echoing mix | (none: it was a false all-clear) | Compare its verdict with `voice_decay.py` | Treat tags as supporting evidence only |
| Peak after encoding | AAC raised the true peak above -1 dBTP | (none) | `audit_audio.py` on the muxed file | Limiter ceiling at -2 dBTP; always audit the final file |
| Speech counted as faults | Detectors flagged consonants and word onsets | (none: false alarms that hid real ones) | `VOICE_STEM=` separates in-speech from outside-speech | Hold only the outside-speech numbers to zero |

## Picture

| Mistake | Cause | What the owner saw | Detector | Fix |
|---|---|---|---|---|
| Tiled frames | The headless renderer, under load, tiles a frame that has large transformed layers; worse with a clip-path or blur on a wrapper around 3D content | "Glitches when dashboards are shown quickly"; a doubled office background | `audit_video.py`: pops and tiled frames | No clip-path or filter on wrappers of 3D layers; render as a sequence; re-render every flagged frame alone (`renderseq.sh`) |
| Dropped layer | A blend mode on a child of a 3D-transformed element | The screen vanishing for a frame | `audit_video.py` pops | No blend modes inside 3D layers |
| Dropped text | A filter left on text at zero strength (`blur(0px)`) | A headline flickering | `audit_video.py` pops (threshold low enough to see text) | Apply a filter only while it does something |
| Blank screens | A CSS background image not loaded when first shown | A white plane | Dense contact sheet | Preload every capture with an image element the renderer waits for |
| A detector blind to the fault | The pop detector looks for change over time; a tiled frame inside a transition is not a pop | The fault he saw was reported clean | The duplicate-region detector was added because of this | When the owner sees something the audit missed, extend the audit before re-rendering |
| Repeated frames | Held stills, slow drifts under the threshold | "Does not feel like 30 frames" | `audit_video.py`: repeated under 3 % | Everything moves a little, always; a held end card is exempt |
| 24-frame footage in a 30-frame film | Footage used as shot | Stutter | `mpdecimate` in `audit_video.py` | Conform by optical flow |
| Sped-up footage | Playing 24 as 30 | People move hurriedly | Eye | Never; conform at normal speed |
| Too fast, then too slow | 2.0 s shots with 5-frame snaps; before that 5.7 s shots | "Too quick"; before that "sleepy" | Cut list average | 3.0 to 3.8 s; 16 to 20 frame transitions |
| Plane off the frame | Screens slid in from outside over 20 frames | A screen cut by the edge | Cut sheets | Enter in place; 5 % safe margin |
| Two captions at once | The outgoing shot's words still showing during the transition; fly-through labels overlapping | Overlapping text | Cut sheets | A shot's words appear after the transition in and are gone before the transition out |
| Banding | Thin moving lines as a background | Scan lines | Cut sheets | No line textures |
| Detached label | "AED" positioned by offset, not by baseline | A label floating up-left of the figure | Eye | Baseline alignment |
| Screens that do not tie or are empty | Captured before the demo data existed | (caught by review) | Capture log against the scene-ready list | Capture only filled screens; say which are missing |

## Process

| Mistake | What happened | Rule now |
|---|---|---|
| Rebuilding an approved logo | The owner approved the first sting; a critic called a later build "simple"; I rebuilt it twice | An approval freezes the file and its source by checksum. A critic never overrides the owner |
| Contradicting instructions acted on | A brief asked for more effects on the logo minutes before the approval of the simple one arrived | When an approval arrives, cancel every earlier instruction that contradicts it, and say so |
| Sharing to find out | Six versions went to the owner, each with a fault he had to find | Nothing is shared until the checklist is green, a non-author has reviewed, and the controller's detectors are clean |
| Sending past the controller | A file was posted to the owner's chat directly, one minute before the order to stop | All deliveries go through the controller |
| Too many films at once | A film, a second cut, six reels, stings and covers in parallel | One film at a time, each accepted before the next |
| Claims in the copy | "Paid. In full. On time." read as a promise | Run the copy standard's search before recording |
| Arabic in the outputs | Arabic stings, captions and a screen were made before the owner ruled them out | Ask which languages before making variants; then search the sources |
