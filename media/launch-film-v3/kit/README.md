# MubinFlow motion kit (Remotion 4.0.300)

Original components that reproduce the transitions and text motion catalogued in `../study/TRANSITIONS.md` and `../study/TYPE-MOTION.md`. Dark stage, paper product screens, one warm accent (`#F0B65A`), IBM Plex Sans. Nothing from the reference films is reused.

```
npm install                      # pinned versions
npm run studio                   # preview
npm run reel                     # 20 s reel -> out/kit-reel.mp4 (system Chrome, concurrency 1, muted)
scripts/stills.sh 100 250        # full-resolution stills
```

## Contract

- Every component is a pure function of a **kit frame**: `useKitFrame()` = Remotion frame + offsets from `<FrameShift>` and `<ShutterBlur>`. No CSS transitions, no clocks, no randomness. Zoom is in log space (`logLerp`).
- **Transitions** mount inside `<Sequence from={cut} durationInFrames={dur}>`; local frame 0 is the first transition frame. Pass scene A wrapped in `<FrameShift by={n}>` so its clock continues; B starts at 0. B must be at rest at p = 1. See `src/KitReel.tsx`.
- Durations are frames at 30 fps; `ms(milliseconds, fps)` converts.
- Easing is an `EaseSpec`: `"linear" | "out" | "outSoft" | "in" | "inOut" | "whip"`, a `[x1,y1,x2,y2]` cubic-bezier, or a function.

## Components and props

| component | props (defaults) |
|---|---|
| `Stage` | `light` 0.5, `tone` "stage" or "paper" |
| `DepthShadow` | `elevation` 0.5, `radius` 18, `ground` true |
| `CameraPush` | `ratePctPerSec` 4, `startScale` 1, `driftPctPerSec` [0,0], `origin` [50,50], `startFrame` 0, `easeInFrames` 12 |
| `TypeLine` | `text` (markup `*bold*`, `_underline_`, `\n`), `start`, `mode` rise / fade / append / mask / scale / type, `staggerMs` 80, `durMs`, `ease`, `sizePct` 10, `weight` 400, `boldWeight` 600, `tracking` [0.02,0], `color`, `accent`, `align`, `maxWidthPct` 72, `lineHeight` 1.28, `underline` {drawMs 330, delayMs 120, travel, color, thicknessEm}, `exit` {at, mode cut / fade / rise, durMs} |
| `TypeAppend` | `TypeLine` with `mode="append"`, `align="left"` (Oracle sentence building) |
| `TypeSwap` | `prefix`, `words[]`, `start`, `everyFrames` 18, `sizePct`, `punchFrames` 4 |
| `DeviceFrame` | `kind` browser / phone, `src` (capture in /public), `width`, `x`, `y`, `scroll` {from,to,start,dur,ease}, `cursor` [{f,x,y}] (0..1 of screen), `clicks[]`, `arc` 0.1, `elevation` |
| `ClickRipple`, `Cursor` | `at`, `x`, `y`, `frames` 9, `spokes` 8 |
| `PaperScreen`, `CountUp` | `variant` run / people / ledger; `to`, `start`, `dur` 14, `decimals` |
| `ShutterBlur` | `samples` 6, `shutter` 0.5 (frames of exposure), `smoothPx`, `enabled` |
| `PushSlide` | `a`, `b`, `dur` 12, `ease` out, `direction`, `parallax` 0.35, `shutter` 0.35, `samples` 8, `zoom` |
| `WhipPan` | `PushSlide` with `dur` 8, `ease` whip, `shutter` 0.8, `samples` 16, `parallax` 1, `zoom` 0.02 |
| `MaskWipe` | `a`, `b`, `dur` 11, `ease` out, `direction`, `bulgePct` 12, `rimColor`, `rimPx` |
| `ShapeWipe` | `dur` 10, `ease` inOut, `origin` %, `skewDeg` 45, `aspect` 1.4, `rimColor` |
| `OccluderWipe` | `dur` 12, `ease` inOut, `direction`, `occluder` (node), `widthX` 1.5, `blurPx` 12 |
| `ScaleThrough` | `dur` 10, `ease` inOut, `origin` %, `r0` px, `rimColor` |
| `ShareElementMorph` | `rect` {x,y,w,h} %, `radiusPx` 18, `dur` 14, `ease` out |
| `DropFlash` | `curve` [0,0,.51,.2,.86,.71,.74,.05,0], `stepMs` 41.7, `swapIdx` 0, `color` |
| `Dip` | `dur` 18, `ease` in, `color`, `hold` 2, `outFraction` 0.6 |
| `Dissolve` | `dur` 8, `ease` inOut, `blurPx` 4 |
| `SliceReveal` | `children`, `start`, `dur` 8, `ease` out, `angleDeg` 28, `color`, `stopAtPct` 62, `cropShiftPx` 160 |
| `WordmarkSlideOut` | `mark`, `text`, `start`, `staggerMs` 40, `durMs` 460, `ease` out, `sizePct` 13 |
| `LowerThird` | `name`, `title`, `start`, `x`, `y`, `width`, `accent` |
| `DimCallout` | `at`, `keys`, `to` 0.24, `label`, `children` |

## Notes

- `TypeLine` modes `rise`, `scale`, `mask` and the `tracking` prop are kit choices (the references do not use them); `append`, `fade`, `type`, `TypeSwap`, the travelling underline and `LowerThird` are measured (`../study/TYPE-MOTION.md`).
- `ShutterBlur` renders the child tree `samples` times: use it on the one element that snaps, keep `samples * scene cost` in mind. The `smoothPx` blur sized from on-screen speed removes stair-step ghosting on fast whips; it switches itself off below 1.2 px.
- Fonts: `public/IBMPlexSans-{400,500,600}.ttf` (loaded with `@remotion/fonts` behind `delayRender`). Captures: `public/capture-home.png`, `public/capture-phone.png` (real product screens from the launch-film build).
