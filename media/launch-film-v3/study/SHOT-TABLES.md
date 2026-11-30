# Shot tables

Method: every candidate boundary from four detectors (ffmpeg `scene` filter at 0.1/0.2/0.3/0.4/0.5, mean-abs luma diff with local-median spike test, 32-bin luma histogram distance, a +/-6 frame span diff for soft transitions, plus a gradient-structure signature) was merged into clusters (events < 14 frames apart). For EVERY cluster a native-fps strip from 10 frames before to 10 after was rendered (strided only when a cluster was longer than 21 frames; those were re-viewed at native fps afterwards: SAP f40-111, f160-240, the four flashes) and LOOKED AT. A second pass rendered first / middle / last frame of every resulting shot and checked that a shot never changes scene inside itself. Confidence: **high** unless the row says otherwise.

Counting rule: every change of picture is one row (boundary). A flash, light leak, wipe or lower-third that sits ON a boundary is an attribute of that row. A flash that sits on a shot that does not change is listed under "in-shot events", not as a boundary.

## Oracle AI Database film  (55.0 s, 30.000 fps, 1280x720)

- **Shots: 29. Boundaries: 28.** Mean shot 1.90 s. Cuts per minute 30.5.
- Boundary types: hard-cut 24, occluder-wipe 1, curved-mask-wipe 1, scale-through 1, dip 1
- ffmpeg scene filter hits (total / of which land within 6 frames of a reviewed boundary): >0.1: 37/33, >0.2: 24/22, >0.3: 21/21, >0.4: 21/21, >0.5: 16/16
- own detector events 44, of which 31 are reviewed boundaries; the other 13 were viewed and are in-shot motion (text appending, UI changes, flash overlays on an unchanged shot, camera moves, gestures) or false positives from handheld shake.

| # | start s | frame | in-transition | frames | shot ends s | shot length s | notes |
|---|---|---|---|---|---|---|---|
| 0 | 0.00 | 0 | (open) | | 1.63 | 1.63 | |
| 1 | 1.63 | 49 | hard-cut | 1 | 2.97 | 1.34 | robot hall -> chip close-up, text "of AI transformation." already running |
| 2 | 2.97 | 89 | hard-cut | 1 | 4.53 | 1.56 | chip -> robot arms, rack-focus in-shot at 2.30 (not a boundary) |
| 3 | 4.86 | 146 | occluder-wipe | 10 | 7.13 | 2.27 | tan coat sweeps L->R across frame; cut hidden at full-coat frame; brand green field revealed under it |
| 4 | 7.13 | 214 | hard-cut | 1 | 7.90 | 0.77 | brand field -> split-screen footage (robot line | analyst) |
| 5 | 7.90 | 237 | hard-cut | 1 | 10.77 | 2.87 | footage -> light paper UI window floating on dark grey |
| 6 | 10.77 | 323 | hard-cut | 1 | 13.33 | 2.56 | UI -> teal particle field, text types in |
| 7 | 13.70 | 411 | curved-mask-wipe | 11 | 14.73 | 1.03 | white panel with convex leading edge sweeps L->R carrying new text; green sliver trails edge |
| 8 | 14.73 | 442 | hard-cut | 1 | 16.77 | 2.04 | white panel -> datacentre aisle |
| 9 | 16.77 | 503 | hard-cut | 1 | 19.33 | 2.56 | datacentre -> brand green field; logo fades in |
| 10 | 19.33 | 580 | hard-cut | 1 | 23.93 | 4.60 | logo lock-up -> new brand-field scene (hills change), text restarts |
| 11 | 23.93 | 718 | hard-cut | 1 | 25.23 | 1.30 | brand field -> chip footage |
| 12 | 25.23 | 757 | hard-cut | 1 | 26.00 | 0.77 | footage -> footage |
| 13 | 26.00 | 780 | hard-cut | 1 | 27.43 | 1.43 | footage -> footage |
| 14 | 27.43 | 823 | hard-cut | 1 | 29.43 | 2.00 | footage -> flat db+magnifier illustration on grey |
| 15 | 29.73 | 892 | scale-through | 9 | 33.97 | 4.24 | magnifier lens grows to fill frame (lens width 17->319 px of 320 in ~9f); code-editor UI sits inside the lens |
| 16 | 33.97 | 1019 | hard-cut | 1 | 35.53 | 1.56 | UI -> earth-at-night footage |
| 17 | 35.53 | 1066 | hard-cut | 1 | 41.27 | 5.74 | footage -> brand field |
| 18 | 41.27 | 1238 | hard-cut | 1 | 41.80 | 0.53 | brand field -> drone footage (start of 10-cut montage, ~0.5 s shots) |
| 19 | 41.80 | 1254 | hard-cut | 1 | 42.30 | 0.50 | montage |
| 20 | 42.30 | 1269 | hard-cut | 1 | 42.80 | 0.50 | montage |
| 21 | 42.80 | 1284 | hard-cut | 1 | 43.33 | 0.53 | montage |
| 22 | 43.33 | 1300 | hard-cut | 1 | 44.37 | 1.04 | montage |
| 23 | 44.37 | 1331 | hard-cut | 1 | 45.40 | 1.03 | montage |
| 24 | 45.40 | 1362 | hard-cut | 1 | 46.47 | 1.07 | montage |
| 25 | 46.47 | 1394 | hard-cut | 1 | 47.50 | 1.03 | montage |
| 26 | 47.50 | 1425 | hard-cut | 1 | 48.53 | 1.03 | montage |
| 27 | 48.53 | 1456 | hard-cut | 1 | 50.23 | 1.70 | montage |
| 28 | 50.80 | 1524 | dip | 17 | 55.00 | 4.20 | footage darkens (mean luma 114->32 over 17 f; best fit linear, last 3 steps larger) into charcoal end card; logo glyph forms over the last footage frames; card holds ~4.8 s |

**In-shot events (not boundaries):**

- 2.30 s (f69): focus-pull, 8 f. rack focus blur->sharp inside one shot
- 9.93 s (f298): ui-handover, 12 f. spinner -> table rows populate inside floating UI
- 31.50 s (f945): ui-handover, 4 f. editor scrolls up, dark chat panel replaces
- 32.20 s (f966): ui-handover, 6 f. chat bubble enters, typing dots
- 32.93 s (f988): ui-handover, 8 f. chat scrolls; rounded code card appears
**Unmatched detector events and ffmpeg scene>0.3 hits (all viewed on native strips; none is a change of picture):**

- 1.03 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 2.30 s (detector): focus-pull: rack focus blur->sharp inside one shot
- 9.93 s (detector): ui-handover: spinner -> table rows populate inside floating UI
- 15.33 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 15.63 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 24.57 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 31.50 s (detector): ui-handover: editor scrolls up, dark chat panel replaces
- 31.60 s (detector): ui-handover: editor scrolls up, dark chat panel replaces
- 32.20 s (detector): ui-handover: chat bubble enters, typing dots
- 32.93 s (detector): ui-handover: chat scrolls; rounded code card appears
- 33.10 s (detector): ui-handover: chat scrolls; rounded code card appears
- 33.20 s (detector): ui-handover: chat scrolls; rounded code card appears
- 34.63 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot

## SAP Sapphire film  (69.49 s, 23.976 fps, 1280x720)

- **Shots: 59. Boundaries: 58.** Mean shot 1.18 s. Cuts per minute 50.1.
- Boundary types: hard-cut 56, shape-wipe 1, jump-cut 1
- ffmpeg scene filter hits (total / of which land within 6 frames of a reviewed boundary): >0.1: 108/89, >0.2: 86/74, >0.3: 68/61, >0.4: 58/55, >0.5: 48/45
- own detector events 73, of which 57 are reviewed boundaries; the other 16 were viewed and are in-shot motion (text appending, UI changes, flash overlays on an unchanged shot, camera moves, gestures) or false positives from handheld shake.

| # | start s | frame | in-transition | frames | shot ends s | shot length s | notes |
|---|---|---|---|---|---|---|---|
| 0 | 0.00 | 0 | (open) | | 1.92 | 1.92 | |
| 1 | 1.92 | 46 | hard-cut | 1 | 2.25 | 0.33 | wordmark "hire" crop -> small logo on navy (hard) |
| 2 | 2.38 | 57 | shape-wipe | 3 | 2.84 | 0.46 | new shot revealed through a skewed-parallelogram mask opening from the logo position (f54-56) |
| 3 | 2.84 | 68 | hard-cut | 1 | 3.00 | 0.16 | burst of 4-6 frame shots |
| 4 | 3.00 | 72 | hard-cut | 1 | 3.17 | 0.17 |  |
| 5 | 3.17 | 76 | hard-cut | 1 | 3.34 | 0.17 |  |
| 6 | 3.34 | 80 | hard-cut | 1 | 3.50 | 0.16 |  |
| 7 | 3.50 | 84 | hard-cut | 1 | 3.75 | 0.25 | cut; warm flash overlay starts 1f later (f85-89) |
| 8 | 3.75 | 90 | hard-cut | 1 | 4.21 | 0.46 |  |
| 9 | 4.21 | 101 | hard-cut | 1 | 5.09 | 0.88 |  |
| 10 | 5.09 | 122 | hard-cut | 1 | 5.80 | 0.71 |  |
| 11 | 5.80 | 139 | hard-cut | 1 | 6.55 | 0.75 |  |
| 12 | 6.55 | 157 | hard-cut | 1 | 7.34 | 0.79 |  |
| 13 | 7.34 | 176 | hard-cut | 1 | 8.22 | 0.88 | cut to LED-sign shot; warm flash overlay f178-182 on the same shot (camera tilts through it) |
| 14 | 8.22 | 197 | hard-cut | 1 | 9.18 | 0.96 |  |
| 15 | 9.18 | 220 | hard-cut | 1 | 11.22 | 2.04 | B-roll (rack focus) -> interview; lower-third bar wipes in f222-231 |
| 16 | 11.22 | 269 | hard-cut | 1 | 12.51 | 1.29 |  |
| 17 | 12.51 | 300 | hard-cut | 1 | 13.68 | 1.17 |  |
| 18 | 13.68 | 328 | hard-cut | 1 | 14.51 | 0.83 |  |
| 19 | 14.51 | 348 | hard-cut | 1 | 15.72 | 1.21 |  |
| 20 | 15.72 | 377 | hard-cut | 1 | 16.52 | 0.80 |  |
| 21 | 16.52 | 396 | hard-cut | 1 | 17.64 | 1.12 |  |
| 22 | 17.64 | 423 | hard-cut | 1 | 19.31 | 1.67 |  |
| 23 | 19.31 | 463 | jump-cut | 1 | 21.90 | 2.59 | jump cut: same take, wide -> tight punch-in |
| 24 | 21.90 | 525 | hard-cut | 1 | 22.61 | 0.71 |  |
| 25 | 22.61 | 542 | hard-cut | 1 | 24.48 | 1.87 |  |
| 26 | 24.48 | 587 | hard-cut | 1 | 27.65 | 3.17 |  |
| 27 | 27.65 | 663 | hard-cut | 1 | 29.78 | 2.13 | cut; warm flash overlay f665-669 on new shot |
| 28 | 29.78 | 714 | hard-cut | 1 | 30.99 | 1.21 |  |
| 29 | 30.99 | 743 | hard-cut | 1 | 32.41 | 1.42 |  |
| 30 | 32.41 | 777 | hard-cut | 1 | 33.28 | 0.87 |  |
| 31 | 33.28 | 798 | hard-cut | 1 | 33.91 | 0.63 |  |
| 32 | 33.91 | 813 | hard-cut | 1 | 34.70 | 0.79 |  |
| 33 | 34.70 | 832 | hard-cut | 1 | 35.54 | 0.84 |  |
| 34 | 35.54 | 852 | hard-cut | 1 | 36.37 | 0.83 |  |
| 35 | 36.37 | 872 | hard-cut | 1 | 37.16 | 0.79 |  |
| 36 | 37.16 | 891 | hard-cut | 1 | 38.04 | 0.88 |  |
| 37 | 38.04 | 912 | hard-cut | 1 | 39.08 | 1.04 |  |
| 38 | 39.08 | 937 | hard-cut | 1 | 39.96 | 0.88 | cut to dutch-angle sign shot; flash overlay f938-943; second cut at f958 |
| 39 | 39.96 | 958 | hard-cut | 1 | 41.62 | 1.66 | cut under end of flash |
| 40 | 41.62 | 998 | hard-cut | 1 | 42.67 | 1.05 | cut after slow pan |
| 41 | 42.67 | 1023 | hard-cut | 1 | 43.92 | 1.25 |  |
| 42 | 43.92 | 1053 | hard-cut | 1 | 45.04 | 1.12 |  |
| 43 | 45.04 | 1080 | hard-cut | 1 | 46.84 | 1.80 |  |
| 44 | 46.84 | 1123 | hard-cut | 1 | 47.51 | 0.67 |  |
| 45 | 47.51 | 1139 | hard-cut | 1 | 48.47 | 0.96 |  |
| 46 | 48.47 | 1162 | hard-cut | 1 | 49.67 | 1.20 |  |
| 47 | 49.67 | 1191 | hard-cut | 1 | 53.51 | 3.84 |  |
| 48 | 53.51 | 1283 | hard-cut | 1 | 54.85 | 1.34 |  |
| 49 | 54.85 | 1315 | hard-cut | 1 | 56.39 | 1.54 |  |
| 50 | 56.39 | 1352 | hard-cut | 1 | 57.02 | 0.63 |  |
| 51 | 57.02 | 1367 | hard-cut | 1 | 58.14 | 1.12 |  |
| 52 | 58.14 | 1394 | hard-cut | 1 | 59.10 | 0.96 |  |
| 53 | 59.10 | 1417 | hard-cut | 1 | 60.77 | 1.67 |  |
| 54 | 60.77 | 1457 | hard-cut | 1 | 61.27 | 0.50 |  |
| 55 | 61.27 | 1469 | hard-cut | 1 | 61.94 | 0.67 |  |
| 56 | 61.94 | 1485 | hard-cut | 1 | 62.60 | 0.66 |  |
| 57 | 62.60 | 1501 | hard-cut | 1 | 65.11 | 2.51 | hard cut onto a full-white warm flash frame; flash overlay f1501-1505 over the new hall shot; wordmark letters enter from right at f1506 |
| 58 | 65.11 | 1561 | hard-cut | 1 | 69.49 | 4.38 | wordmark -> navy end card |

**In-shot events (not boundaries):**

- 0.50 s (f12): brand-shape-reveal, 25 f. parallelogram slides in; wordmark Sapphire enters from right, cropped; sparkle glints
- 3.55 s (f85): flash-leak, 5 f. after cut f84; double peak (luma 107->235->91)
- 7.42 s (f178): flash-leak, 5 f. on LED sign shot
- 9.38 s (f225): lower-third-in, 9 f. navy bar from 1px line to full width
- 24.48 s (f587): lower-third-in, 9 f. 
- 27.74 s (f665): flash-leak, 5 f. on diamond-balloon shot
- 34.70 s (f832): lower-third-in, 5 f. 
- 39.12 s (f938): flash-leak, 6 f. on dutch-angle sign shot
- 49.67 s (f1191): lower-third-in, 9 f. 
- 62.60 s (f1501): flash-leak, 5 f. full-white frame at the cut, orange band, clears by f1505
- 63.52 s (f1523): slice-reveal, 7 f. diagonal navy slice sweeps bottom-right over the Sapphire wordmark, cropping it to phire
- 68.61 s (f1645): fade-out, 10 f. end card fades to black
**Unmatched detector events and ffmpeg scene>0.3 hits (all viewed on native strips; none is a change of picture):**

- 0.50 s (detector): brand-shape-reveal: parallelogram slides in; wordmark Sapphire enters from right, cropped; sparkle glints
- 1.00 s (ffmpeg>0.3): brand-shape-reveal: parallelogram slides in; wordmark Sapphire enters from right, cropped; sparkle glints
- 1.04 s (detector): brand-shape-reveal: parallelogram slides in; wordmark Sapphire enters from right, cropped; sparkle glints
- 1.08 s (ffmpeg>0.3): brand-shape-reveal: parallelogram slides in; wordmark Sapphire enters from right, cropped; sparkle glints
- 1.17 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 7.63 s (ffmpeg>0.3): flash-leak: on LED sign shot
- 7.63 s (detector): flash-leak: on LED sign shot
- 7.67 s (ffmpeg>0.3): flash-leak: on LED sign shot
- 10.39 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 20.10 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 21.27 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 27.94 s (detector): flash-leak: on diamond-balloon shot
- 27.94 s (ffmpeg>0.3): flash-leak: on diamond-balloon shot
- 28.49 s (ffmpeg>0.3): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 29.15 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 39.37 s (detector): flash-leak: on dutch-angle sign shot
- 39.37 s (ffmpeg>0.3): flash-leak: on dutch-angle sign shot
- 40.58 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 49.05 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 51.55 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 52.14 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 63.52 s (detector): slice-reveal: diagonal navy slice sweeps bottom-right over the Sapphire wordmark, cropping it to phire
- 64.36 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot

## Odoo launch film  (145.28 s, 25.000 fps, 1280x720)

- **Shots: 42. Boundaries: 41.** Mean shot 3.46 s. Cuts per minute 16.9.
- Boundary types: hard-cut 17, scale-through 4, dissolve 4, whip-pan 4, shared-element-morph 3, camera-zoom 3, push-slide 3, illustration-handover 2, slice-reveal 1
- ffmpeg scene filter hits (total / of which land within 6 frames of a reviewed boundary): >0.1: 39/30, >0.2: 19/14, >0.3: 16/11, >0.4: 12/7, >0.5: 12/7
- own detector events 65, of which 44 are reviewed boundaries; the other 21 were viewed and are in-shot motion (text appending, UI changes, flash overlays on an unchanged shot, camera moves, gestures) or false positives from handheld shake.

| # | start s | frame | in-transition | frames | shot ends s | shot length s | notes |
|---|---|---|---|---|---|---|---|
| 0 | 0.00 | 0 | (open) | | 0.80 | 0.80 | |
| 1 | 1.28 | 32 | shared-element-morph | 12 | 1.40 | 0.12 | grey "oo" letters slide left behind the purple "o" ring (letter collapse with blur); ring becomes ring of tiny app icons |
| 2 | 1.60 | 40 | scale-through | 5 | 5.92 | 4.32 | icon ring bursts outward with radial motion blur (4-5f) and lands in the app grid |
| 3 | 6.40 | 160 | camera-zoom | 12 | 6.92 | 0.52 | push into app grid ~x2.2 (log-space) then cursor enters |
| 4 | 7.20 | 180 | dissolve | 7 | 8.20 | 1.00 | click ripple (8 spokes), icons fade through white, kanban UI fades in (cross-dissolve ~6f) |
| 5 | 8.60 | 215 | camera-zoom | 10 | 10.80 | 2.20 | board scales ~x2 into a card, layout reflows |
| 6 | 11.08 | 277 | camera-zoom | 7 | 12.60 | 1.52 | click ripple then zoom into the lead form (x~2.3) |
| 7 | 12.92 | 323 | dissolve | 8 | 14.20 | 1.28 | lead form -> product catalogue: new screen rises with blur, crossfade |
| 8 | 14.64 | 366 | whip-pan | 11 | 17.64 | 3.00 | catalogue -> quotation form, horizontal streak blur, ~440 ms |
| 9 | 18.04 | 451 | illustration-handover | 10 | 18.92 | 0.88 | envelope line-art on white; grey curved wave rises from bottom as next scene |
| 10 | 19.80 | 495 | push-slide | 22 | 23.04 | 3.24 | quotation document slides UP from below, 22f, near-linear with soft ends |
| 11 | 23.04 | 576 | hard-cut | 1 | 27.76 | 4.72 | document -> phone portal with customer avatar sticker |
| 12 | 27.76 | 694 | hard-cut | 1 | 32.04 | 4.28 | phone -> desktop quotation form (after ripple on button) |
| 13 | 32.04 | 801 | hard-cut | 1 | 40.64 | 8.60 | quotation -> planning gantt (cursor clicks tab just before) |
| 14 | 40.88 | 1022 | whip-pan | 6 | 45.32 | 4.44 | chat+gantt -> blank with horizontal streaks -> Documents UI, dark panel slides in from right |
| 15 | 45.48 | 1137 | scale-through | 4 | 48.00 | 2.52 | document list -> full-screen invoice, document zooms up |
| 16 | 48.40 | 1210 | dissolve | 10 | 51.64 | 3.24 | invoice -> vendor bill, crossfade with zoom blur |
| 17 | 51.64 | 1291 | hard-cut | 1 | 55.68 | 4.04 | bill UI -> pale circle chat scene |
| 18 | 55.68 | 1392 | hard-cut | 1 | 62.04 | 6.36 | chat -> rounded inventory window pops in |
| 19 | 62.32 | 1558 | dissolve | 7 | 65.64 | 3.32 | window fades to pale grey, chat scene |
| 20 | 65.88 | 1647 | illustration-handover | 6 | 72.16 | 6.28 | chat bubble slides up and out, line-art box + phone appear |
| 21 | 72.36 | 1809 | push-slide | 5 | 77.04 | 4.68 | phone swipes left with blur, map UI slides in; box exits |
| 22 | 77.04 | 1926 | hard-cut | 1 | 81.04 | 4.00 | phone -> chat scene |
| 23 | 81.04 | 2026 | hard-cut | 1 | 85.04 | 4.00 | chat -> POS UI |
| 24 | 85.04 | 2126 | hard-cut | 1 | 103.00 | 17.96 | POS -> website builder |
| 25 | 103.16 | 2579 | scale-through | 4 | 107.00 | 3.84 | click ripple, product tile expands into product page |
| 26 | 107.00 | 2675 | hard-cut | 1 | 110.44 | 3.44 | product page -> chat scene |
| 27 | 110.44 | 2761 | hard-cut | 1 | 117.08 | 6.64 | chat -> email builder UI |
| 28 | 117.32 | 2933 | whip-pan | 6 | 122.88 | 5.56 | builder -> chat panel, strong horizontal blur |
| 29 | 122.88 | 3072 | hard-cut | 1 | 124.48 | 1.60 | palette -> dashboard; counters count up over ~12f |
| 30 | 124.48 | 3112 | hard-cut | 1 | 126.40 | 1.92 | click ripple, sales dashboard -> expenses dashboard, count-up + bars grow |
| 31 | 126.64 | 3166 | scale-through | 6 | 128.36 | 1.72 | click ripple, a panel expands to full chart, bars animate up |
| 32 | 128.36 | 3209 | hard-cut | 1 | 131.04 | 2.68 | chart -> chat scene |
| 33 | 131.04 | 3276 | hard-cut | 1 | 134.12 | 3.08 | chat -> perspective wall of tilted screens |
| 34 | 134.28 | 3357 | whip-pan | 4 | 135.12 | 0.84 | wall -> single calendar, zoom-streak blur 4f |
| 35 | 135.12 | 3378 | hard-cut | 1 | 136.12 | 1.00 | calendar -> dark video-learning UI |
| 36 | 136.12 | 3403 | hard-cut | 1 | 137.24 | 1.12 | -> org chart |
| 37 | 137.64 | 3441 | push-slide | 10 | 138.08 | 0.44 | org chart -> form builder slides in from right, strong ease-out |
| 38 | 138.08 | 3452 | hard-cut | 1 | 139.16 | 1.08 | form builder -> knowledge doc (cut at f3452, after the cursor move at 137.84) |
| 39 | 139.48 | 3487 | shared-element-morph | 8 | 141.84 | 2.36 | doc -> module circle ("Sales") with orbiting app icons |
| 40 | 142.32 | 3558 | shared-element-morph | 12 | 142.88 | 0.56 | icon ring contracts to a point, becomes the "o" ring of the logo |
| 41 | 143.20 | 3580 | slice-reveal | 8 | 145.28 | 2.08 | "doo" letters slide out from behind the ring, end card holds ~2.3 s |

**In-shot events (not boundaries):**

- 66.80 s (f1670): ui-handover, 5 f. coffee-bag illustration drops in from right; phone UI swaps
- 68.56 s (f1714): ui-handover, 3 f. second bag falls in from top (duplicate stack)
- 71.00 s (f1775): ui-handover, 8 f. bag drops into box, flaps close
- 87.80 s (f2195): hard-cut, 1 f. website hero swaps (same page)
- 93.20 s (f2330): ui-handover, 2 f. AI popover opens; modal at 94.04
- 99.32 s (f2483): ui-handover, 3 f. modal closes, generated text lands, toast
- 101.48 s (f2537): push-slide, 8 f. vertical scroll: tiles rise from bottom
- 104.40 s (f2610): ui-handover, 6 f. click ripple on ADD TO CART, toast, page scroll
- 120.24 s (f3006): hold-dim, 1 f. frame drops to ~24% brightness in one frame; key-chip callout "cmd+K / ctrl+K" appears
- 120.88 s (f3022): ui-handover, 1 f. command palette pops in over the dim, typed query
- 139.88 s (f3497): ui-handover, 1 f. word in the circle swaps: Sales -> Supply chain (hard word swap)
**Unmatched detector events and ffmpeg scene>0.3 hits (all viewed on native strips; none is a change of picture):**

- 1.88 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 12.88 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 19.72 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 20.96 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 35.64 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 46.68 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 66.80 s (detector): ui-handover: coffee-bag illustration drops in from right; phone UI swaps
- 68.56 s (detector): ui-handover: second bag falls in from top (duplicate stack)
- 87.80 s (detector): hard-cut: website hero swaps (same page)
- 87.80 s (ffmpeg>0.3): hard-cut: website hero swaps (same page)
- 93.20 s (detector): ui-handover: AI popover opens; modal at 94.04
- 93.64 s (detector): ui-handover: AI popover opens; modal at 94.04
- 94.04 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 94.04 s (ffmpeg>0.3): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 99.32 s (detector): ui-handover: modal closes, generated text lands, toast
- 99.32 s (ffmpeg>0.3): ui-handover: modal closes, generated text lands, toast
- 101.48 s (detector): push-slide: vertical scroll: tiles rise from bottom
- 104.40 s (detector): ui-handover: click ripple on ADD TO CART, toast, page scroll
- 104.52 s (detector): ui-handover: click ripple on ADD TO CART, toast, page scroll
- 111.92 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 114.16 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot
- 120.24 s (detector): hold-dim: frame drops to ~24% brightness in one frame; key-chip callout "cmd+K / ctrl+K" appears
- 120.24 s (ffmpeg>0.3): hold-dim: frame drops to ~24% brightness in one frame; key-chip callout "cmd+K / ctrl+K" appears
- 120.88 s (detector): ui-handover: command palette pops in over the dim, typed query
- 120.88 s (ffmpeg>0.3): ui-handover: command palette pops in over the dim, typed query
- 133.04 s (detector): text appending, cursor or UI state change, camera move, gesture or handheld shake inside one shot

## Reconciliation with the earlier counts

The earlier pass counted ffmpeg `scene>0.3` hits: Oracle 21, SAP 68, Odoo 16. Against reviewed boundaries: Oracle AI Database film: 29 shots, 28 boundaries; SAP Sapphire film: 59 shots, 58 boundaries; Odoo launch film: 42 shots, 41 boundaries. SAP 68 includes flash frames and lower-third bars (not boundaries) and misses the sub-0.25 s montage cuts; Odoo 16 misses all dissolves, zooms and whips because those change gradually.
