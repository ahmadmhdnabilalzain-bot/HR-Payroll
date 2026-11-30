# Sound study (measured, not heard)

I cannot hear. Everything here is a measurement of the decoded audio (`tools/audio.py`, `tools/audio2.py`, `tools/asr_sherpa.py`) or an inference from it. Where a claim needs listening I say so. Confidence tags as elsewhere.

## 1. Loudness and dynamics

| film | integrated LUFS | loudness range | true peak | tempo (librosa beat tracker) | notes |
|---|---|---|---|---|---|
| Oracle | **-18.1** | 5.7 LU | -6.6 dBFS | 114.8 bpm (inter-beat median 0.511 s, std 0.022 s; the first estimate was 117.5) | quiet master with 6.6 dB of headroom `[H]` |
| SAP | **-14.0** | 2.6 LU | **-0.4 dBFS** | 129.2 bpm (IBI 0.441 s) | loud, compressed, near full scale `[H]` |
| Odoo | **-14.8** | 5.1 LU | **+0.7 dBFS** | 112.3 bpm (IBI 0.534 s) | true peak above full scale: would clip a strict limiter `[H]` |

Tempo `[M]`: the tracker can lock on half or double time; the three values are consistent with the picture rhythm at those speeds. For MubinFlow: master to -14 to -16 LUFS with true peak <= -1 dBTP (do not copy Odoo's peak).

## 2. Is there a voice?

I decoded each film in 4 s windows (2 s hop) with a local Whisper small.en (sherpa-onnx, CPU) and kept the model's own labels.

- **Oracle: no speech.** Every window is labelled "[Music]" / "(upbeat music)" until the silent tail. The film is music plus text; the on-screen text is the narration. `[M]` (a whisper model labelling music is strong evidence but not proof; the earlier full-file transcript attempt failed for lack of a downloadable model).
- **Odoo: no speech.** The windows return "[MUSIC PLAYING]", "(upbeat music)" or a spurious one-word "you" (a known Whisper artefact on music-only audio, discarded). Narration is the chat bubbles. `[M]`
- **SAP: speech throughout 0 to 64 s**, interview audio with several speakers over a music bed; the last 4.5 s (65.5 to 69.5 s) is music only then fade. The transcript is machine output and is NOT verified by listening; names and words are unreliable. It is quoted in `COPY.md` as a *structure* aid only.

## 3. Cuts against the music (do hits land on cuts?)

Method: reviewed hard-cut times (frame index / fps; picture start_time 0.033 to 0.042 s, audio start 0), librosa onsets (hop 11.6 ms), percussive-only onsets (HPSS), and beat-tracker beats. For each cut, the signed offset to the nearest event (event minus cut; positive = the sound arrives after the picture). The null is 400 random cut sets of the same size on the same audio. Resolution limits: the detector hop is 11.6 ms; one video frame is 33 ms (Oracle), 42 ms (SAP), 40 ms (Odoo), so offsets under about 1 frame are not resolvable.

| film | hard cuts | within 80 ms of a beat | null (random cuts) | p | median signed offset to nearest beat (sign unreliable) | spread (MAD) |
|---|---|---|---|---|---|---|
| **Oracle** | 24 | **67 %** | 28 % | **< 0.001** | **+60 ms** (about +27 ms after removing the 33 ms video start offset) | **18 ms** |
| SAP | 57 | 35 % | 33 % | 0.42 | -12 ms | 110 ms |
| Odoo | 17 | 47 % | 29 % | 0.12 | -9 ms | 148 ms |

- **Oracle's cuts are locked to the beat grid within about one frame**: 67 % of cuts fall within 80 ms of a tracked beat against 28 % for random cuts, with a spread (MAD) of 18 ms around a median offset of +60 ms. The sign of that offset is NOT reliable: onset and beat detectors lag the true attack by tens of milliseconds and the video start offset is 33 ms, so I do not claim that cuts lead or lag the beat. That is the only film whose picture is demonstrably cut to the music; the beat is 0.51 s, so cuts sit on every 1, 2 or 4 beats (the ten-cut montage at 41.27 to 48.53 s has cut intervals 0.53, 0.50, 0.50, 0.53, 1.03, 1.03, 1.07, 1.03, 1.03 s = 1, 1, 1, 1, 2, 2, 2, 2, 2 beats).
- **SAP and Odoo show no alignment I can distinguish from chance** (p 0.42 and 0.12). SAP's voice carries the edit; its cuts follow the speech and the energy, not a grid. Odoo cuts follow UI actions (click, then reaction), not beats. This does not prove that no cut was ever placed on a hit.
- Percussive-only onset alignment is the same story (Oracle 54 % within 80 ms against 38 % null, p 0.06).
- **Rule for MubinFlow:** if the film is music-led, put cuts on the beat grid (within one frame) and check the offset by rendering and listening; if it is voice or UI-led, cut on the action and let the music fall where it falls.

## 4. Where the music drops out, and silence

| film | what the audio does |
|---|---|
| Oracle | builds from -35 dB at 0 s to full level by 1.5 s; runs to 49 s at -17 to -18 dB; **music stops at the end dip (50.2 s)** and the end card holds in **silence for 4.4 s** (50.69 to 55.08 s below -55 dB). The silence is an editorial choice: the logo sits alone. `[H]` |
| SAP | voice and music continuous to 64 s; quiet tail then a **4 s fade-out** under the end card (RMS from -17 to -46 dB over 66 to 69.5 s) `[H]` |
| Odoo | starts after 0.5 s of silence; runs to 142.8 s; **decays during the logo slide-out** and is silent from 143.66 s: the last 1.7 s is the held end card `[H]` |

## 5. Voice against music (ducking)

I cannot separate stems. A proxy: band energy in 40 to 150 Hz (where speech is weak) and 300 to 3400 Hz (where speech lives), 1 s windows, SAP only.

- 40 to 150 Hz: 24.0 dB during speech windows (1 to 63 s) against 23.1 dB in the music-only tail (65.5 to 68.5 s): **+0.9 dB**, i.e. the music bed's low end is not dipped under speech (N = 62 and 3 windows; the tail music may also be quieter by itself, so this is an upper bound on the duck depth, not a measurement of one).
- 300 to 3400 Hz: 31.3 dB with speech against 14.7 dB music-only: the speech sits about 16 dB above the bed in the voice band (an upper bound for the same reason).
- Conclusion `[L]`: SAP's mix is "voice on top of a steady bed", not a visibly ducked bed. The hyperframes-audio guidance (carve the bed in the 1 to 3 kHz voice band instead of dropping its level) is the better target for MubinFlow, with `carve.mjs` at the default strength 0.8.

## 6. Limits

- No listening, so nothing about timbre, mix balance, SFX character, or reverb.
- Odoo and Oracle have no voice, so there is no voice/music ducking data for them.
- Sample-accurate sync cannot be claimed: a 23 ms codec delay and 11.6 ms analysis hop sit under the 33 to 42 ms frame.
