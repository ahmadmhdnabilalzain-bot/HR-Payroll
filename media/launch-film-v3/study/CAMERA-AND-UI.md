# Camera, in-shot motion, UI shots, device frames, depth, colour

Method: for every shot of 1.0 s or longer I tracked sparse features (Lucas-Kanade) between frames 0.1 s apart, fitted a similarity transform with RANSAC at 320x180, accumulated log-scale and translation, and fitted a line over the shot (`tools/camera2.py`). The inlier ratio and the residual of the fit are the confidence: a row is only quoted as a camera move when inliers >= 0.8 and the log-scale residual <= 0.01 (30 of 70 shots). Earlier frame-by-frame scale estimates were discarded: per-frame steps of 0.05 to 0.1 % are below the measurement floor.

## 1. Slow push-ins (rate in percent scale per second, log space)

| film | shot | push %/s | length s | total scale | drift | conf |
|---|---|---|---|---|---|---|
| Oracle | 0.1 to 1.5 (robot hall) | **8.5** | 1.4 | x1.12 | none | H (residual 0.0025) |
| Oracle | 14.93 to 16.63 (datacentre aisle) | **13.5** | 1.7 | x1.24 | none | H |
| Oracle | 26.2 to 27.3 | 2.5 | 1.1 | x1.03 | tiny | M |
| Oracle | 27.6 to 29.3 (illustration) | 0.0 | 1.7 | x1.00 | none | H |
| SAP | 12.72 to 13.56 (expo) | 12.9 | 0.8 | x1.10 | 2 %W/s | H |
| SAP | 29.99 to 30.86 (diamond screen) | **42.9** | 0.9 | x1.4 | 1.6 %W/s | M (residual 0.0036) |
| SAP | 48.67 to 49.55 | 4.5 | 0.9 | x1.04 | 3.4 %W/s | H |
| SAP | other interview/B-roll holds | 0.0 to 0.5 | 1 to 2 | x1.0 | none | H |

Findings:
- **Stock and event footage gets a push-in, almost always linear in log scale, 4 to 13 %/s over 1 to 2 s (ending 4 to 24 % larger).** Interviews and locked-off holds do not move.
- A fast push (43 %/s) is used once, on a hero stage graphic, as a punch before a cut.
- **UI shots are not pushed at all.** 16 of the 18 clean Odoo UI shots measure exactly 0.00 %/s push and 0.00 drift (a locked-off camera). Motion in those shots is the cursor, the click ripple and the UI state changing. The "push" in Odoo is a separate, fast *zoom transition* into a card or button (`TRANSITIONS.md` A12), not a slow dolly.
- No parallax layers were detected in the three films (the global-transform fits have residual < 0.01 in every clean shot; real parallax would show as a larger residual). Depth is produced by shadows, device frames and depth of field, not by moving layers at different speeds. `[M]` (I cannot rule out small parallax under 0.5 px per frame).
- Kit: `CameraPush` (`ratePctPerSec` default 4, `driftPctPerSec`, `origin`, `easeInFrames` 12 so the move does not start with a pop; scale is `s0 * (1 + r)^t`, i.e. log space). For hero stills use 5 to 8; keep UI at 0 and move the cursor instead.

## 2. Cursor and click animation (Odoo)

| thing | measured | conf |
|---|---|---|
| cursor path | curved rather than straight `[M]`; about 20 frames (0.8 s) for a screen-width move at 25 fps `[L]` (read off a strip, not tracked); bow size and easing are kit estimates | M / L |
| click | a press squash of the cursor (the 0.88 scale over 5 f in the kit is a kit choice, not measured), then the ripple | L |
| ripple | **8 thin dark spokes** radiating from the click point, live 4 frames (160 ms), **start 4 to 8 frames before the screen reacts** (so the click reads as the cause) | H |
| screen reaction | a dissolve (6 to 8 f) or a zoom (6 to 10 f), never a hard cut right on the click | H |
| hover | cursor rests on the target for 4 to 8 frames before the click | M |

Kit: `DeviceFrame cursor={[{f,x,y},...]} clicks={[frame]} arc={0.1}`, `ClickRipple` (spokes 8, frames 9 at 30 fps, thin accent ring added for the dark stage).

## 3. Device frames and UI shots

- **Odoo** shows product screens (a) full-bleed at 16:9 with the app chrome visible, (b) in a **phone frame** with a soft diffuse drop shadow (22 to 26 s, 65 to 77 s), (c) inside a **rounded window** with a soft outer shadow on a pale ground (51 to 62 s), (d) as a **3D tilted wall** of screens (131 to 134 s). Corner radius about 2 to 3 % of the screen width on windows `[L]` (eyeballed, not measured).
- **Oracle** shows one UI as a **small floating paper window on a dark ground** (7.9 to 10.7 s, about 35 % of frame width, light UI on grey-black): the contrast between paper and stage is the point.
- **SAP** has no product UI.
- MubinFlow match: paper screens on a dark stage is exactly the Oracle treatment; Odoo supplies the phone, window and wall treatments. Kit: `DeviceFrame kind="browser" | "phone"` with a real capture (`src`), scroll over the capture (`scroll`), three-layer shadow.

## 4. Depth: shadows, blur, ground

- Shadows seen (eyeballed, sizes not measured `[L]`): Odoo phone and window have a **large, soft, low-opacity** shadow plus a tight contact edge; Oracle's floating window sits on a darker ground with a light edge and almost no shadow (contrast does the work).
- Depth of field is used on footage (Oracle 2.3 s rack focus, 8 frames; SAP B-roll with soft foreground).
- Kit: `DepthShadow` (three stacked box-shadows plus an optional ground ellipse; `elevation` 0..1 raises it).

## 5. Colour, grade, contrast, texture (`tools/pacing.py`)

| film | dominant colours (share of pixels over 160 sampled frames) | luma p5 / p50 / p95 | mean saturation |
|---|---|---|---|
| Oracle | near-black #151617 27 %, deep green brand field #25402E 27 %, grey #909796 14 %, navy #1D3243 13 % | 11 / 50 / 243 | 0.33 |
| SAP | near-black navy #0D0D1F 38 %, blue-grey #363548 16 %, warm skin/stage #7D6856 13 %, light #DEE0DE 13 %, brand blue #4F60C1 9 % | 3 / 63 / 226 | 0.49 |
| Odoo | off-white #F7FBFC 59 %, light grey #E4E8E9 19 %, dark #473E3A 8 %, #1D1515 6 % | 36 / 246 / 253 | 0.08 |

- Oracle and SAP **grade footage cool and dark with a warm accent** (Oracle: amber underline on green; SAP: warm light leaks on blue). One warm element against a cool field is the shared device. Matches the MubinFlow palette rule (dark stage, one warm accent).
- Odoo is **bright, low-saturation and flat**: products on white, colour only in the icons and illustration. Contrast between scenes comes from alternating a white chat scene with a UI scene.
- Gradients: Oracle uses a flat brand field with a **slightly lighter curved hill graphic** (a 2-tone green); SAP uses **diagonal parallelograms with gradient fills** at the edges. Texture: Oracle's green field may carry a fine grain `[L]` (I saw a faint texture on the strips; not measured); SAP none seen.
- Per-second mean luma alternates strongly in Oracle (dark footage / bright white wipe panel / dark green) and SAP (dark stage / bright interview), never in Odoo.

## 6. Pacing (shot length)

| film | shots | mean s | median s | cuts / min | histogram of shot lengths (s: count) |
|---|---|---|---|---|---|
| Oracle | 29 | 1.83 | 1.40 | 30.5 | <0.5: 4, 0.5-1: 5, 1-1.5: 6, 1.5-2: 5, 2-3: 5, 4-6: 4 |
| SAP | 59 | 1.14 | 0.92 | 50.1 | <0.5: 9, 0.5-1: 24, 1-1.5: 13, 1.5-2: 7, 2-3: 3, 3-4: 2, 4-6: 1 |
| Odoo | 42 | 3.25 | 2.82 | 16.9 | <0.5: 2, 0.5-1: 7, 1-1.5: 3, 1.5-2: 4, 2-3: 5, 3-4: 9, 4-6: 7, 6-10: 4, 10-20: 1 |

- **Held frames:** Oracle holds its logo end card about 4.5 s (4.2 s from the end of the dip, 4.8 s from the start of it); SAP holds the end card 4.4 s then fades; Odoo holds its end card 2.3 s. Longest Odoo shot 17.9 s (website-builder demo, but something moves inside it every 2 to 4 s). Oracle's longest shots (5.7 s, 4.6 s) are text-on-brand-field cards where words build up.
- **Rhythm against tempo:** shot lengths expressed in beats at each film's measured tempo: Oracle median 2.7 beats (52 % of shots land within +/-0.15 beat of a whole number, against about 30 % expected by chance), SAP median 2.0 beats (only 17 % near whole numbers: SAP's cuts are not on a bar grid), Odoo median 5.3 beats (33 %). Oracle is the only film with a measurable beat structure in its shot lengths. `[M]`: the beat tracker's tempo may be off by a factor of two.
