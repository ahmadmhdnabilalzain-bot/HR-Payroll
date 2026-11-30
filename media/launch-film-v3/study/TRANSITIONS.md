# Transition catalogue

Source: the three owner-supplied reference films (study only, nothing reused). Every row below was read off native-fps strips (10 frames before to 10 after each boundary, see `SHOT-TABLES.md` and `evidence/`), and the numeric parameters were measured by tracking pixels over frames (`tools/measure2.py`, `tools/measure.py`).

**Confidence tags.** `[H]` high: seen at native fps and the number is a direct count or a clean fit. `[M]` medium: seen clearly, parameter from a short or noisy series. `[L]` low: inferred, or the fit is not constrained by the data (a 6 to 10 sample series cannot pin a 4-parameter bezier; where that is the case the entry names the *family* and says so).

**How durations are written.** Frames at the film's own fps (Oracle 30, SAP 23.976, Odoo 25) and milliseconds. Kit components take frames at the composition fps (30), so convert with `frames = ms * 30 / 1000`.

**Easing method.** For each tracked move I normalised the series to 0..1, trimmed the settled ends, and compared against a small family (linear, ease-in, ease-out, in-out, exponential decay). Cubic-bezier numbers are given only as "best match inside the family"; the optimiser sits at its bounds for several series, so none of them is a measurement of the animator's curve. Spring parameters are NOT reported: no series showed overshoot (settling from above), so a spring is not supported by the data.

## Summary of counts (boundaries only; in-shot effects are in section B)

| film | shots | hard cut | jump cut | flash on arrival | shape wipe | occluder wipe | curved-mask wipe | scale-through | dissolve | dip | whip | push-slide | camera zoom | shared-element morph | illustration hand-over | slice reveal |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Oracle | 29 | 24 | 0 | 0 | 0 | 1 | 1 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| SAP | 59 | 56 | 1 | (5 flashes sit on hard cuts, counted in the 56) | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Odoo | 42 | 17 | 0 | 0 | 0 | 0 | 0 | 4 | 4 | 0 | 4 | 3 | 3 | 3 | 2 | 1 |

Reading: Oracle and SAP are cut films (86 % and 95 % hard cuts) whose craft is cut rhythm, one designed wipe, and a bold type system. Odoo is a motion-graphics film: 59 % of its boundaries are designed transitions, and almost all of them are *camera moves through the product UI* (zoom, whip, slide) rather than effects layered over it.

---

## A. Boundary transitions

### A1. Hard cut  `[H]`
- **Where:** Oracle 24 (e.g. 1.63, 2.97, 7.13, 7.90, the ten-cut montage 41.27 to 48.53), SAP 56 (e.g. 5.09, 11.22, 36.37), Odoo 17 (23.04, 51.64, 81.04, 85.04, 128.36).
- **Frames:** 1. The first frame after the cut is the finished new picture (checked on every strip). No frame of black, white or blend.
- **Variants seen:** (a) *montage burst*: SAP 2.84 to 4.21 s, six cuts 4 to 6 frames apart (0.17 to 0.25 s per shot), Oracle 41.27 to 48.53 s, ten cuts at 0.5 to 1.0 s each (cut interval 0.53 s, 1.03 s, 1.07 s... roughly one per beat pair). (b) *same-subject punch*: SAP 19.31 s (jump cut, wide to tight on the same take, about x1.8). (c) *UI cut in a device*: Odoo 23.04 (document to phone portal).
- **Build:** `<Sequence>` boundary. Nothing to animate; the craft is what is on both sides (matching eye-line, matching scale, text that continues across the cut). In the kit nothing is needed beyond the scene `Sequence` pair used by `KitReel`.

### A2. Occluder wipe (foreground object hides the cut)  `[H look, M timing]`
- **Where:** Oracle 4.53 s (strip `oracle_01`, boundary B04).
- **Frames:** 10 at 30 fps (333 ms) from the coat entering to leaving; the swap happens on the frame when the object covers the frame; the brand field is already under the object.
- **Motion:** object enters from the left edge and exits right, near-constant speed with a slight ease; object is out of focus (large soft shape, about 12 px blur at 1080p equivalent).
- **Kit:** `OccluderWipe` (`dur` 12, `ease` inOut, `widthX` 1.5 of frame width, `blurPx` 12, `occluder` slot for a real foreground element, default a warm slab). Swap is at p = 0.5.

### A3. Curved-edge mask wipe  `[H]`
- **Where:** Oracle 13.33 s, `oracle_03` (B09): a white panel with a convex leading edge sweeps left to right carrying new text; particles of the old scene remain visible on the far side of the edge.
- **Frames:** 11 (366 ms). Tracked edge x (fraction of width) for frames 396..: 0, 0, 0.01, 0.20, 0.38, 0.53, 0.64, 0.73, 0.80, 0.86, 0.91, 0.95, 0.99. First visible step is 0.19 W, then steps of 0.18, 0.15, 0.11, 0.09, 0.07, 0.06, 0.05, 0.04, 0.04 : each step is about **0.78 x the previous**.
- **Easing:** exponential decay (critically damped, no overshoot, starts at its highest speed). Family `ease-out` strong. Closest named curve: `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out). `[M]` on the exact curve, `[H]` on the family.
- **Shape:** the edge is a circular arc whose mid point leads its ends by about 12 to 14 % of frame width (read off strip). A trailing accent sliver stays on the far left of the new panel (brand colour).
- **Kit:** `MaskWipe` (`dur` 11, `ease` out, `bulgePct` 12, `direction`, `rimColor`, `rimPx`).

### A4. Scale-through (lens or tile grows until it is the next scene)  `[H look, M numbers]`
- **Where:** Oracle 29.43 s (magnifier lens, strip `oracle_06` B19); Odoo 45.32 (list to full-screen invoice), 103.0 (product tile to product page), 126.4 (dashboard cell to full chart).
- **Oracle lens frames:** lens width as a fraction of frame width, per frame from f878: 0.05, 0.05, 0.05, 0.12, 0.19, 0.29, 0.41, 0.54, 0.66, 0.76, then full. Growth per frame 0.07, 0.075, 0.10, 0.12, 0.125, 0.125, 0.10 : **close to linear after a 3-frame slow start**, 9 to 10 frames (300 to 333 ms). The next scene (a dark code editor) is already running inside the lens; it is not a still.
- **Easing family:** in-out (soft start, linear middle, hard stop when it covers the frame). `[M]`
- **Kit:** `ScaleThrough` (`origin` %, `r0` px, `dur` 10, `ease` inOut, rim ring in accent that fades out; A scales 1 to 1.1 while B scales 0.88 to 1 for depth). For rectangular tiles use `ShareElementMorph`.

### A5. Shared-element morph (tile to screen)  `[M]`
- **Where:** Odoo 45.32, 103.0, 126.4, plus the logo ring becoming a ring of app icons (0.80 s) and the icon ring contracting into the logo ring (141.84 to 142.88 s).
- **Frames:** 4 to 8 at 25 fps (160 to 320 ms) for UI tiles; 10 to 12 f (400 to 480 ms) for the logo/icon ring.
- **Build:** B is clipped by an `inset(... round r)` that animates from the tile rectangle to the full frame while r goes to 0; A scales up 5 % and dims 30 %; B content scales 0.9 to 1 around the tile centre.
- **Kit:** `ShareElementMorph` (`rect` {x,y,w,h} in %, `radiusPx`, `dur` 14, `ease` out).

### A6. Shape wipe (brand-shaped mask)  `[H look, L timing]`
- **Where:** SAP 2.25 s, f54 to f56 (strip `sap_native_a`): a skewed parallelogram opens from the logo position and the new shot lives inside it; hard cuts follow at f68.
- **Frames:** 3 at 23.976 fps (125 ms). Skew about 45 degrees, aspect about 1.4 before skew. It is a pop, not a reveal: nothing in the shot moves.
- **Kit:** `ShapeWipe` (`origin` %, `skewDeg` 45, `aspect` 1.4, `dur` 10 f by default so it reads, `ease` inOut; the size grows in log space, constant growth rate, so there is no pop at 30 fps).

### A7. Flash / light leak on arrival  `[H]`
- **Where:** SAP, five times: f85 (3.55 s), f178 (7.42 s), f665 (27.7 s), f938 (39.1 s), f1501 (62.6 s).
- **Pattern (4 of 5):** the hard cut comes first (f84, f176, f663, f937); the flash starts **one to two frames later** (f85 after cut f84; f178 after f176; f665 after f663; f938 after f937) and overlays the new shot. The fifth (f1501) cuts onto a full-white frame.
- **Frames:** 5 to 6 at 23.976 fps (208 to 250 ms), **double peak**. Mean luma on f172..f183: 107 107 106 106 107 107 182 136 235 212 216 91. As a white-overlay opacity over the new shot that is: 0.51, 0.20, 0.86, 0.71, 0.74, then 0. A warm orange band sweeps in from the left edge for the first 2 frames.
- **Why it works:** it is an *accent on arrival*, not a cover for the cut; the new picture was already on screen.
- **Kit:** `DropFlash` (`curve`, `stepMs` 41.7, `swapIdx`, `color`; defaults reproduce the measured curve, swap at the first frame, flash two frames later).

### A8. Dip to a held card  `[H]`
- **Where:** Oracle 50.23 s, strip `oracle_12` (B36): footage darkens to the end card; logo arrives on the held card and holds 4.8 s.
- **Frames:** mean luma 114 to 32 over 17 frames (567 ms). Steps per frame: -2, -1, -3, -2, -4, -3, -5, -3, -4, -4, -5, -5, -6, -5, -8, -9, -13 : **accelerating ramp** (ease-in), then a flat 32 for the hold. A logo glyph forms over the last footage frames (49.9 s) before the full wordmark.
- **Kit:** `Dip` (`dur` 18, `ease` in, `color`, `hold`, `outFraction`).
- Also seen: SAP end card fade to black over 10 f (68.6 s) and Odoo's fade to white-grey (62.04 s, 7 f).

### A9. Dissolve through a bright frame  `[M]`
- **Where:** Odoo 6.92 (after a click ripple, icons fade to white then the kanban appears, about 7 f at 25 fps), 12.60 (8 f), 48.00 (10 f, with zoom blur), 62.04 (7 f).
- **Kit:** `Dissolve` (`dur` 8, `blurPx` 4 bridging blur, `ease` inOut). Emil's note applies: a crossfade with a little blur looks like one object transforming, not two objects overlapping.

### A10. Whip pan with motion blur  `[H look, M timing]`
- **Where:** Odoo 14.20 (11 f, 440 ms), 40.64 (6 f), 117.08 (6 f), 134.12 (zoom-streak, 4 f). Strips `odoo_02`, `odoo_13`, `odoo_14`.
- **Motion:** pure horizontal translation of the whole picture, both scenes in frame at once (A leaves as B arrives), strong streak blur on the peak frames, the incoming picture is sharp 2 to 3 frames before it stops.
- **Easing family:** fast start, long tail (the opposite of a symmetric whip). Series B07 (11 f) and B40 (8 f) both leave about 60 % of the travel in the first 3 frames. `[M]`; the bezier optimiser returned different corner points for each series, so there is no single curve to quote.
- **Blur:** shutter about 0.7 to 1 frame; at peak the travel is 0.2 to 0.35 W per frame, i.e. streaks of 250 to 600 px.
- **Kit:** `WhipPan` (`dur` 8, `ease` whip, `shutter` 0.8, `samples` 16, `direction`, `parallax` 1, `zoom` 0.02) built on `PushSlide` and `ShutterBlur`. The kit adds a per-sample blur (`smoothPx`) sized from the on-screen speed so 16 copies read as smear instead of stair-step ghosts.

### A11. Push-slide (B pushes A)  `[H]`
- **Where:** Odoo 18.92 (document slides up from below), 72.16 (phone swipes left with blur), 137.24 (form builder slides in from the right).
- **Frames and easing:**
  - Document slide-up: 22 to 26 f at 25 fps (0.9 to 1.0 s); near-linear with soft ends (fit RMSE 0.002 against a mild in-out). `[H]`
  - Form-builder slide-in: 10 to 15 f (400 to 600 ms); strong ease-out (first step is 25 % of the travel). `[M]`
  - Phone swipe: 5 f with motion blur. `[M]`
- **Kit:** `PushSlide` (`direction`, `parallax` 0.35, `dur` 12, `ease` out, `shutter` 0.35, `zoom`).

### A12. Camera zoom into the UI  `[M]`
- **Where:** Odoo 5.92 (grid, about x2.2 to x2.4 in 9 to 12 f), 8.20 (board, about x2), 10.80 (about x2.3 into the lead form), 126.40.
- **Frames and law:** log-scale fit over the 9-frame zoom at 5.92 s has residual 0.003 against an ease-in-out with a late peak (`cubic-bezier(0.8, 0.4, 0.85, 1.05)` is the best match in the family, `[L]` on the numbers). The speed is constant in log space (a dolly), not in linear scale.
- **Kit:** `CameraPush` for slow pushes (log space by construction); for the fast zoom use `ScaleThrough` or `ShareElementMorph`.

### A13. Illustration hand-over  `[M]`
- **Where:** Odoo 17.64 (envelope line-art; grey wave rises from the bottom as the next scene), 65.64 (chat bubble slides up and out; box and phone line-art appear).
- **Build:** flat line-art on a white or pale-grey field; the next scene arrives as a curved band from one edge. Use `MaskWipe` with a large `bulgePct` and `direction` rotated, or `PushSlide` with parallax.

### A14. Slice reveal / letters from behind the mark  `[H]`
- **Where:** SAP 63.52 s (diagonal slab sweeps from the lower right, cropping the wordmark to its tail, 7 f); SAP 0.50 to 1.17 s (parallelogram plus wordmark entering cropped from the right, sparkle glints); Odoo 142.88 s (the letters "doo" slide out from behind the ring "o", 8 f).
- **Kit:** `SliceReveal` (`angleDeg` 28, `stopAtPct` 62, `cropShiftPx` 160, `dur` 8, `ease` out); `WordmarkSlideOut` (`staggerMs` 40, `durMs` 460, `ease` out; the mark sits above the letters so they emerge from behind it).

---

## B. In-shot effects that carry a cut-like beat

| effect | where | frames | parameters | kit |
|---|---|---|---|---|
| Click ripple: 8 thin black spokes burst from the click point | Odoo 6.92, 10.8, 13.7 (f-8..-3 before the change), 27.7, 103.0, 104.4, 124.5 | spokes live 4 f (160 ms), start 4 to 8 f before the screen change | length 2 to 3 cursor sizes, stroke about 2 px at 1080p, no ring | `ClickRipple` (spokes 8, frames 9, accent ring added) |
| Cursor path | Odoo 5.9 to 6.9 | about 20 f (0.8 s) for a screen-width move | curved, not straight (arc about 8 to 15 % of the path length) | `DeviceFrame cursor`, `arc` |
| Hold-dim + key callout | Odoo 120.24 | **1 frame** drop to 24 % brightness (mean luma 206 to 50), key chips appear | instant, not a fade | `DimCallout` (`to` 0.24) |
| Command palette pop | Odoo 120.88 | 1 to 2 f | appears over the dim | child of `DimCallout` |
| Word swap in a fixed slot | Odoo 139.88, 141.84 ("Sales", "Supply chain", "Accounting", "Websites", "Human resources"); Oracle 4.5 to 6 s | hard swap, 1 f | icons keep moving around the slot | `TypeSwap` |
| Count-up | Odoo 122.88, 124.48 | about 12 f (480 ms) ease-out | tabular numerals | `CountUp` |
| Lower-third bar | SAP 9.38, 24.48, 34.7, 49.67 | line then bar: about 9 f (375 ms) | 1 px line first, then it fills to a navy bar with a brand-shape wedge at the left; name text then reveals over about 10 f | `LowerThird` |
| Rack-focus | Oracle 2.30 | 8 f | blur to sharp inside one shot | (use `filter: blur` on a layer) |
| UI hand-over inside a floating window | Oracle 9.93 (spinner to table), 31.5 to 33.0 (editor to chat to code card) | 4 to 8 f each | window stays, content swaps | `DeviceFrame` children |

---

## C. Catalogue row to kit component, props, measured default

| catalogue row | component | props that matter | default (measured source) |
|---|---|---|---|
| A1 hard cut | `Sequence` pair | none | 1 f |
| A2 occluder wipe | `OccluderWipe` | `dur`, `ease`, `direction`, `occluder`, `widthX`, `blurPx` | 12 f, inOut, 1.5 W, 12 px (Oracle 4.53 s) |
| A3 curved-edge mask wipe | `MaskWipe` | `dur`, `ease`, `direction`, `bulgePct`, `rimColor` | 11 f, out, 12 % (Oracle 13.33 s) |
| A4 scale-through | `ScaleThrough` | `origin`, `r0`, `dur`, `ease`, `rimColor` | 10 f, inOut (Oracle 29.43 s) |
| A5 shared-element morph | `ShareElementMorph` | `rect`, `radiusPx`, `dur`, `ease` | 14 f, out (Odoo 103.0 s) |
| A6 shape wipe | `ShapeWipe` | `origin`, `skewDeg`, `aspect`, `dur`, `ease` | 10 f, inOut, 45 degrees (SAP 2.25 s, slowed to read at 30 fps) |
| A7 flash on arrival | `DropFlash` | `curve`, `stepMs`, `swapIdx`, `color` | 0.51 0.20 0.86 0.71 0.74 0, 41.7 ms steps (SAP) |
| A8 dip | `Dip` | `dur`, `ease`, `color`, `hold`, `outFraction` | 18 f, in (Oracle 50.23 s) |
| A9 dissolve | `Dissolve` | `dur`, `ease`, `blurPx` | 8 f, inOut, 4 px |
| A10 whip | `WhipPan` | `dur`, `ease`, `direction`, `shutter`, `samples`, `zoom` | 8 f, whip, 0.8, 16 (Odoo 14.2, 40.6, 117.1 s) |
| A11 push-slide | `PushSlide` | `dur`, `ease`, `direction`, `parallax`, `shutter`, `zoom` | 12 f, out, 0.35 (Odoo 137.24 s) |
| A12 slow camera | `CameraPush` | `ratePctPerSec`, `driftPctPerSec`, `origin`, `startFrame`, `easeInFrames` | 4 %/s, log space (see `CAMERA-AND-UI.md`) |
| A14 slice / slide-out | `SliceReveal`, `WordmarkSlideOut` | `angleDeg`, `stopAtPct`, `cropShiftPx`; `staggerMs`, `durMs` | 28 degrees, 62 %; 40 ms, 460 ms |
| B ripple, cursor, device | `DeviceFrame`, `ClickRipple` | `cursor[]`, `clicks[]`, `arc`, `scroll`, `elevation` | 8 spokes, 9 f |
| B dim + keys | `DimCallout` | `at`, `keys`, `to` | 1 f, 0.24 |
| B lower third | `LowerThird` | `name`, `title`, `start`, `accent` | 3 + 6 + 8 f |
| B count-up | `CountUp` | `to`, `start`, `dur`, `decimals` | 14 f, out |
| B depth | `DepthShadow` | `elevation`, `radius`, `ground` | three-layer shadow |
| shutter smear | `ShutterBlur` | `samples`, `shutter`, `smoothPx` | 6, 0.5 (film default); whip 16, 0.8 |

## D. Rules the references follow, which the kit enforces

1. **Cut at peak velocity, and match direction and speed on both sides** (Oracle curved wipe, Odoo whips; also the hyperframes `cut-catalog` principle). The kit transitions put both scenes in motion in the same direction.
2. **The first frame after a cut is the new picture** (no blank, no flash frame). `DropFlash` swaps on frame 0 and flashes later.
3. **Zoom in log space** so a dolly reads as constant rate (`logLerp`, `CameraPush`).
4. **Blur only the beats that snap** (whips, slams), and size the blur to the subject: heavy blur on full-frame surfaces, light on text (hyperframes motion-blur and cut-catalog rules). The reel uses blur on one whip and the slide only.
5. **One designed transition per idea, hard cuts between related shots** (Oracle: 4 designed transitions among 28 boundaries; SAP: 1 among 58 plus 5 flashes; Odoo: 24 among 41).
