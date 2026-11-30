# Type motion and text reveal

Evidence: Oracle is a text film (no voice; its text is the narration), SAP is voice and image with plates, Odoo carries its story in chat bubbles. All numbers measured from native frames (`tools/textreveal.py`, `tools/typemetrics.py`, crop strips `evidence/oracle_crop_*.jpg`), tags `[H] [M] [L]` as in `TRANSITIONS.md`.

## 1. Size, position, margins (Oracle, 1280x720; the cleanest sample)

| measure | value | conf |
|---|---|---|
| tallest glyph (ascender to baseline) | **7.9 % of frame height** on every line (7.6 to 8.3), so font size is about **10.5 %** of frame height (76 px at 720p, 113 px at 1080p) | H |
| two-line block line pitch | 14.7 % of frame height (line-height about 1.38) | H |
| vertical position | single line centred at 50 % (45.8 to 55.7 % box); two-line blocks centred at 51 % | H |
| line width | 30 to 71 % of frame width (a 24-character line spans 14.5 to 85.2 %) | H |
| minimum side margin | **14.5 %** of width | H |
| weight | regular for the sentence, **semibold/bold for one key word per card**, same colour (white) | H |
| accent colour | one word per scene may take a warm tint (Oracle: "unlock" in coral on the teal slide); the amber underline is the only recurring accent | M |
| alignment | centred cards; sentence-building lines are *laid out in final form* and then revealed word by word, so the left edge never moves | H |

Kit defaults follow: `TypeLine sizePct 10`, `lineHeight 1.28` (a little tighter than the reference to survive a second line), `maxWidthPct 72`, `weight 400`, `boldWeight 600`.

## 2. How text arrives and leaves

| mode | seen | parameters measured | kit |
|---|---|---|---|
| **In-place word fade (sentence building)** | Oracle throughout (e.g. 35.5 s "with Oracle AI Database,", 37.1 s "developers can be more productive") | each word ramps from 0 to full over **2 to 4 frames at 30 fps (70 to 130 ms)**, brightness ramps grey to white; word starts follow each other **2.3 frames apart on average in that line** (f1069, f1072, f1073, f1076 = 3, 1, 3 frames) but 5 to 11 frames apart in the next lines ("It's" / "an" / "AI-optimized" at +0, +9, +14 f; "that" / "simplifies" / "app development" at 0, +11, +18 f). Cadence is NOT constant: it follows the sentence's phrasing | H on the ramp, M on cadence | `TypeLine mode="append"` / `TypeAppend` (`staggerMs` 100, `durMs` 120, `ease` linear) |
| **Hard replace** | Oracle: a card is removed in one frame and the next card starts at once (no exit animation) | exit = 0 frames | `TypeLine exit={{at, mode:"cut"}}` |
| **Hard word swap in a slot** | Odoo 139.2 to 141.84 s ("Sales", "Supply chain", "Accounting", "Websites", "Human resources") | the label changes on one frame; five labels over about 2.6 s, so about 0.5 s each on average `[M]` (individual swap times read off 2 to 4 frame strips, not tabulated) | `TypeSwap` (`everyFrames` 18 = 0.6 s, punch 1.06 over 4 f; the punch is a kit addition) |
| **Per-character typing in a chat bubble** | Odoo chat scenes (bubbles type in); Oracle 10.8 s ("To unlock the potential" types in word by word, finishing in 10 to 20 f) | **not measured** for Odoo: one strip shows only "Th" seven frames after the bubble appears, so the speed is unknown `[L]`; Oracle word cadence about 3 to 5 f `[M]` | `TypeLine mode="type"` (34 ms per char is a kit choice) |
| **Mask / rise reveal** | Not found in these three films: none of them slides words out of a clipped line box; their type is flat and fast | n/a | `TypeLine mode="rise"` is a kit choice (premium editorial feel), parameters from Emil: 420 ms, `out` ease, 80 ms stagger. Flagged **kit-derived, not measured** (rendered and checked in the `TypeModes` composition) |
| **Scale / blur-in** | not found | n/a | `TypeLine mode="scale"`, kit-derived |
| **Per-word wipe** | not found | n/a | `TypeLine mode="mask"`, kit-derived |
| **Tracking change** | not found: references do not animate letter-spacing | n/a | `tracking` defaults to `[0, 0]`. A non-zero start re-flows the line while words land (later words move), which contradicts the "left edge never moves" modes, so use it only with `rise` or `scale`. Kit-derived |

**Honest summary of the finding:** the premium feel of these films' type comes from *restraint and cadence*, not from per-word motion tricks. Words appear in place, fast, in the order they are read; one word is bolder; one mark (the underline) moves.

## 3. The key-word and underline system (Oracle)

- **Bold word:** one word (rarely two) per card is heavier: "promises", "real solutions", "already", "more", "transforms", "data", "endless", "possibilities.". The bold word is the *payoff or hinge* of the card, never a filler.
- **Underline** (amber, about 0.09 em thick, about 0.15 em below baseline; `[M]` on the numbers). Reading `evidence/oracle_crop_underline.jpg` (f184 to f203):
  1. the bar **draws left to right under the first word** ("right") over about 9 frames (f190 to f199, 300 ms) **at constant speed** (linear fit RMSE 0.028; ease-out 0.173);
  2. then the bar **travels**: its tail retracts from the left while its head extends to the right, until only a short bar remains under the payoff word ("now"), f200 to f203 (4 frames);
  3. it then holds under the payoff word until the cut (about 11 frames more).
  So the underline is a small *moving* mark that carries the eye from the phrase to the payoff. Same device on "more" (19.8 s) and on "to practical use" (24.4 s).
- **Kit:** `TypeLine underline={{ drawMs: 330, delayMs: 120, travel: true, thicknessEm: 0.09 }}` with `_word_` markup; `travel` hands the bar from one marked word to the next (head leads, tail follows), both at constant speed. Default draw 330 ms (matches the 9-frame measurement). The reel's first scene shows the travelling underline on two marked words.

## 4. Reading speed and hold time (Oracle, 108 words in 55 s)

Hold per card measured from first word on to the cut or replacement:

| card | words | hold s | words per second |
|---|---|---|---|
| You've heard promises of AI transformation. | 6 | 2.7 | 2.2 |
| But what about real solutions that can help improve your business right now? | 13 | 4.2 | 3.1 |
| To unlock the potential of generative AI, you need AI to meet your data | 14 | 4.0 | 3.5 |
| where it already lives. | 4 | 2.0 | 2.0 |
| Oracle AI Database does just that. | 6 | 2.6 | 2.3 |
| It's more than a database... | 5 | 1.6 | 3.1 |
| It's an AI-optimized converged data engine that simplifies app development | 11 | 3.0 | 3.7 |
| and puts AI to practical use. | 6 | 1.3 | 4.6 |
| Whether handling different types of data, from relational, to JSON, to vectors | 12 | 4.2 | 2.9 |
| with Oracle AI Database, developers can be more productive | 9 | 3.7 | 2.4 |
| and businesses can deliver more value. | 6 | 2.1 | 2.9 |
| closing sentence, 5 one-to-three-word cards (1.0 s each) | 11 | 5.1 | 2.2 |

- Median **2.9 words per second** (175 wpm), range 2.0 to 4.6. Short cards of 3 to 4 words never leave the screen in under **1.0 s**. Long cards (12 to 14 words) get 4 s.
- **Rule of thumb that fits the data:** hold = build time (0.3 to 1.0 s) + 0.30 s per word, floor 1.0 s. The kit does not enforce it; the script writer should.
- Odoo chat bubbles: 5 to 10 words, typed in over 1.0 to 1.5 s then held 1.0 to 2.0 s; the bubbles carry the narration so the reader finishes the sentence about when the screen action lands.
- SAP: on-screen words are almost only name plates; the storytelling is spoken (machine transcript, `COPY.md`).

## 5. Lower-third plates (SAP)  `[M]`

Navy bar, white name in semibold (height about 4 % of frame `[L]`, eyeballed), a smaller light title under it, a brand wedge at the left. Animation: a 1 px line draws across, the bar fills upward over about 6 f, the name fades in left to right over about 10 f (total about 9 f for the bar, 375 ms at 24 fps). No exit animation: the plate leaves on the next cut. Appears 0 to 4 frames after the cut into the interview shot. Kit: `LowerThird`.

## 6. Counters and numerals

Odoo dashboards count up from 0 over about 12 frames (480 ms) with ease-out and tabular numerals; bars grow in the same window. Kit: `CountUp` (`dur` 14 f, `ease` out, `fontVariantNumeric: tabular-nums`).

## 7. Implications for MubinFlow type

1. Set body cards at about 10 % of frame height, centred, 14 % side margins, one bold word.
2. Reveal in place (`append` or `fade`); keep `rise` for the few hero lines where you want polish and accept it is a kit choice, not something the references do.
3. Replace text on the cut, do not animate it out.
4. One accent mark in motion (the travelling underline) per scene at most.
5. Budget hold time with the 0.30 s per word rule; never below 1.0 s.
