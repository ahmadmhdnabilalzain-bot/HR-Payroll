# MubinFlow motion kit (Remotion 4.0.300)

Original components that reproduce the transitions and text motion catalogued in `../study/TRANSITIONS.md` and `../study/TYPE-MOTION.md`. Dark stage, paper product screens, one warm accent (`#F0B65A`), IBM Plex Sans. Nothing from the reference films is reused.

```
npm install                      # pinned versions
npm run studio                   # preview
scripts/reel.sh [out.mp4]         # 20 s reel, chunked with retries (system Chrome, concurrency 1, muted); `npm run reel` is the plain single-pass render and can die when Chrome's GPU process restarts
scripts/stills.sh 100 250        # full-resolution stills
```

## Contract

- Every component is a pure function of a **kit frame**: `useKitFrame()` = Remotion frame + offsets from `<FrameShift>` and `<ShutterBlur>`. No CSS transitions, no clocks, no randomness. Zoom is in log space (`logLerp`).
- **Transitions** mount inside `<Sequence from={cut} durationInFrames={dur}>`; local frame 0 is the first transition frame. Pass scene A wrapped in `<FrameShift by={n}>` so its clock continues; B starts at 0. B must be at rest at p = 1. See `src/KitReel.tsx`.
- Durations are frames at 30 fps; `ms(milliseconds, fps)` converts.
- Easing is an `EaseSpec`: `"linear" | "out" | "outCubic" | "outSoft" | "soft" | "in" | "inOut" | "whip"`, a `[x1,y1,x2,y2]` cubic-bezier, or a function.

## Components and props

| component | props (defaults) |
|---|---|
| `Stage` | `light` 0.5, `tone` "stage" or "paper" |
| `Dither` | `opacity` 0.035. Mount once at the top of the composition (static noise that breaks 8-bit banding in the dark gradient) |
| `DepthShadow` | `elevation` 0.5, `radius` 18, `ground` true |
| `CameraPush` | `ratePctPerSec` 4, `startScale` 1, `driftPctPerSec` [0,0], `origin` [50,50], `startFrame` 0, `easeInFrames` 12 |
| `TypeLine` | `text` (markup `*bold*`, `_underline_`, `\n`), `start`, `mode` rise / fade / append / mask / scale / type, `staggerMs` 80, `durMs`, `ease`, `sizePct` 10, `weight` 400, `boldWeight` 600, `tracking` [0,0], `color`, `accent`, `align`, `maxWidthPct` 72, `lineHeight` 1.28, `underline` {drawMs 330, delayMs 120, travel, color, thicknessEm}, `exit` {at, mode cut / fade / rise, durMs} |
| `TypeAppend` | `TypeLine` with `mode="append"`, `align="left"` (Oracle sentence building) |
| `TypeSwap` | `prefix`, `words[]`, `start`, `everyFrames` 18, `sizePct`, `punchFrames` 4 |
| `DeviceFrame` | `kind` browser / phone, `src` (capture in /public), `srcAspect` (image height / width; defaults 0.625 browser, 4.1667 phone), `width`, `x`, `y`, `scroll` {from,to,start,dur,ease}, `cursor` [{f,x,y}] (0..1 of screen), `clicks[]`, `arc` 0.1, `elevation` |
| `ClickRipple`, `Cursor` | `at`, `x`, `y`, `frames` 9, `spokes` 8 |
| `PaperScreen`, `CountUp` | `variant` run / people / ledger; `to`, `start`, `dur` 14, `decimals` |
| `ShutterBlur` | `samples` 8 (rounded up to a power of two; averaged as a binary tree of 50 % overlays to avoid 8-bit rounding darkening), `shutter` 0.5 (frames of exposure), `smoothPx`, `enabled` |
| `PushSlide` | `a`, `b`, `dur` 12, `ease` out, `direction`, `parallax` 0.35, `shutter` 0.35, `samples` 8, `zoom` |
| `WhipPan` | `PushSlide` with `dur` 8, `ease` soft, `shutter` 0.8, `samples` 16, `parallax` 1, `zoom` 0.02 |
| `MaskWipe` | `a`, `b`, `dur` 17, `ease` outCubic, `direction` right / left / down / up, `bulgePct` 12, `rimColor`, `rimPx` |
| `ShapeWipe` | `dur` 10, `ease` inOut, `origin` %, `skewDeg` 45, `aspect` 1.4, `rimColor` |
| `OccluderWipe` | `dur` 12, `ease` inOut, `direction`, `occluder` (node), `widthX` 1.5, `blurPx` 12 |
| `ScaleThrough` | `dur` 10, `ease` linear, `origin` %, `r0` px, `rimColor` |
| `ShareElementMorph` | `rect` {x,y,w,h} %, `radiusPx` 18, `dur` 14, `ease` out |
| `DropFlash` | `curve` [0,0,.51,.2,.86,.71,.74,0,0], `stepMs` 41.7, `swapIdx` 0, `color`; give it a window of at least 12 frames at 30 fps so the curve reaches its last sample |
| `Dip` | `dur` 18, `ease` linear, `color`, `hold` 2, `outFraction` 0.6 |
| `Dissolve` | `dur` 8, `ease` inOut, `blurPx` 0 (a bridging blur of 2-4 px helps, but a full-frame blur over layers with large shadows crashed Chrome's GPU raster in this environment, frames 259-269 of the reel, so it is opt-in) |
| `SliceReveal` | `children`, `start`, `dur` 8, `ease` out, `angleDeg` 28, `color`, `stopAtPct` 62, `cropShiftPx` 160 |
| `WordmarkSlideOut` | `mark`, `text`, `start`, `staggerMs` 40, `durMs` 460, `ease` out, `sizePct` 13 |
| `LowerThird` | `name`, `title`, `start`, `x`, `y`, `width`, `accent` |
| `DimCallout` | `at`, `keys`, `to` 0.24, `label`, `children` |

## Notes

- `TypeLine` modes `rise`, `scale`, `mask` and the `tracking` prop are kit choices (the references do not use them); `append`, `fade`, `type`, `TypeSwap`, the travelling underline and `LowerThird` are measured (`../study/TYPE-MOTION.md`).
- `ShutterBlur` renders the child tree `samples` times: use it on the one element that snaps, keep `samples * scene cost` in mind. The `smoothPx` blur sized from on-screen speed removes stair-step ghosting on fast whips; it switches itself off below 1.2 px.
- Easing presets are labelled with the measured series they come from (`src/kit/time.tsx`, `../study/TRANSITIONS.md` section E). `out`, `inOut`, `outSoft`, `in` are design choices, not measurements.
- **Not built:** a dedicated zoom-to-target (Odoo's fast zoom into a card); use `ShareElementMorph` or `ScaleThrough`.
- Test compositions for code paths the reel does not show: `TypeModes` (all six `TypeLine` modes), `MaskUpTest` (vertical `MaskWipe`) and `GroundTest` (probes of the dark ground in plain, transformed, shadowed, `PushSlide` and `ShutterBlur` contexts, used to find the compositing darkening); render with `scripts/still.sh TypeModes 70`.
- Fonts: `public/IBMPlexSans-{400,500,600}.ttf` (loaded with `@remotion/fonts` behind `delayRender`). Captures: `public/capture-home.png`, `public/capture-phone.png` (real product screens from the launch-film build).

## Reel QA (`/tmp/claude-0/media/v3/kit-reel.mp4`, 600 frames, 1920x1080, 30 fps, no audio stream)

Rendered by `scripts/reel.sh` (50-frame chunks, each retried; Chrome's GPU process dies intermittently on this machine) with JPEG quality 100 intermediates, so the file is full-range `yuvj420p`. Checked with `../study/tools/`:

- **Pops:** no frame that differs from both neighbours while the neighbours match each other (`flicker`): 0 pops in 600 frames.
- **Corner patches** (four 200x200 patches, every frame): every step of 2 levels or more sits inside a designed join (whip 141-146, flash 218-224, occluder 352-361, dim 454, scale-through 485-489, push 521-525, slice 541-542, dip 574+). No step at the first or last frame of a join after the fixes below.
- **Camera push smoothness** (feature tracking at full resolution): jitter of the log-scale second difference relative to the push velocity is 0.08 (S1) and 0.05 (S6), against 0.16 and 0.34 for the real camera pushes in the Oracle reference. Measured push rate 0.00162 log-scale per frame = 4.9 %/s for a 5 %/s setting.
- **Temporal second-difference ratio** D2/D1 on crops of the pushes is 1.30 and 1.38, against 1.23 to 1.27 for the reference footage: that metric is dominated by content and compression noise and cannot separate shimmer from it; the tracked-smoothness figure above is the discriminating one.
- **Banding:** a row of the dark ground had 9 distinct levels and a 96 px median run length before the dither, 16 levels and 2 px runs after; the frame-to-frame difference of the static ground is 0.0 (the dither never shimmers).
- **Tile seams:** none found. The 256 px column-boundary test is not meaningful on 8-bit gradients, so I also inspected full-resolution frames of the whip and the shape wipe by eye (`../study/evidence/kit_reel_*`).

Defects found and fixed while checking (each re-rendered and re-measured): (1) a whip's stacked sub-frame copies showed stair-step ghosts, fixed with a per-sample blur sized from the on-screen speed; (2) 15 stacked 50-100 % layers darkened the dark ground by about 6 levels on the first and last frame of the whip (8-bit compositing rounding), fixed with a balanced binary tree of 50 % overlays plus a one-level veil (residual step 0.8 level); (3) transitions never reached progress 1 on their last rendered frame (progress ran over `dur` instead of `dur - 1`), a pop of up to 6 % of the travel; (4) the shape wipe opened in 2 frames at its first setting; (5) a full-frame `Dissolve` blur crashed Chrome's GPU raster on frames 259 to 269, so it is opt-in; (6) the dither first placed inside each `Stage` behaved differently inside transformed layers, so it is now one global overlay.
