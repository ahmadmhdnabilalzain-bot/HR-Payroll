import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "./theme";
import { ShutterBlur } from "./ShutterBlur";
import { EaseSpec, lerp, logLerp, prog, useKitFrame, useKitSize } from "./time";

/**
 * Between-scene transitions. Contract: mount inside a <Sequence from={cutStart} durationInFrames={dur}>.
 * Local kit frame 0 is the first frame of the transition. Scene A keeps playing (wrap it in
 * <FrameShift by={...}> so its own clock continues), scene B starts at 0. After `dur` the parent
 * Sequence ends and the caller shows B alone, so B must be at rest at p = 1.
 * Rule (motion-reel): the first frame after a cut shows the new picture, never a blank or a full flash.
 */
export type TransitionBase = {
  a: React.ReactNode;
  b: React.ReactNode;
  /** length in frames at the composition fps */
  dur?: number;
  ease?: EaseSpec;
};

const Fill: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <AbsoluteFill style={style}>{children}</AbsoluteFill>
);

/* ------------------------------------------------------------------ push / whip */

export type PushSlideProps = TransitionBase & {
  /** direction the CONTENT travels. 'left' = B enters from the right. */
  direction?: "left" | "right" | "up" | "down";
  /** A moves at this fraction of B's speed (1 = rigid push, 0.3 = parallax: B slides over a slower A) */
  parallax?: number;
  /** sub-frame shutter in frames (0 = no blur). Whip default 0.9, push default 0.35 */
  shutter?: number;
  samples?: number;
  /** slight scale pop of the pair at peak velocity (zoom-blur feel) */
  zoom?: number;
  /** per-sample blur that hides stair-step ghosting (on by default; off = pure sub-frame stacking) */
  smooth?: boolean;
};

const PushInner: React.FC<Required<Pick<PushSlideProps, "direction" | "parallax" | "zoom" | "dur">> & { ease: EaseSpec; a: React.ReactNode; b: React.ReactNode }> = ({ a, b, direction, parallax, zoom, dur, ease }) => {
  const f = useKitFrame();
  const { width, height } = useKitSize();
  const p = prog(f, 0, dur - 1, ease);
  const vec = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[direction];
  const size = vec[0] !== 0 ? width : height;
  const bell = Math.sin(Math.PI * p); // 0 at both ends
  const sc = 1 + zoom * bell;
  return (
    <Fill>
      <Fill style={{ transform: `translate(${vec[0] * p * size * parallax}px, ${vec[1] * p * size * parallax}px) scale(${sc})` }}>{a}</Fill>
      <Fill style={{ transform: `translate(${-vec[0] * (1 - p) * size}px, ${-vec[1] * (1 - p) * size}px) scale(${sc})`, boxShadow: "0 0 80px rgba(0,0,0,0.25)" }}>{b}</Fill>
    </Fill>
  );
};

/** Both scenes on screen, B pushes A. Measured: Odoo B52 slide-in, 10 f at 25 fps, strong ease-out. */
export const PushSlide: React.FC<PushSlideProps> = ({ a, b, dur = 12, ease = "out", direction = "left", parallax = 0.35, shutter = 0.35, samples = 8, zoom = 0, smooth = true }) => {
  const f = useKitFrame();
  const { width, height } = useKitSize();
  const size = direction === "left" || direction === "right" ? width : height;
  // px travelled per frame at this frame (finite difference of the eased progress) -> spacing between sub-frame copies
  const speed = Math.abs(prog(f + 0.5, 0, dur - 1, ease) - prog(f - 0.5, 0, dur - 1, ease)) * size;
  const spacing = (speed * shutter) / Math.max(1, samples - 1);
  // below about 1 px of smear the sub-frame copies add nothing but 8-bit rounding (they darken a dark ground by a few levels), so render plain
  const smear = speed * shutter;
  return (
    <ShutterBlur enabled={shutter > 0 && smear > 1} shutter={shutter} samples={samples} smoothPx={smooth ? Math.min(48, spacing * 0.55) : 0}>
      <PushInner a={a} b={b} dur={dur} ease={ease} direction={direction} parallax={parallax} zoom={zoom} />
    </ShutterBlur>
  );
};

/** Whip pan: a push with rigid parallax, a fast-start ease and a long shutter. Measured: Odoo B07 / B40 / B117 s, 6-11 f. */
export const WhipPan: React.FC<PushSlideProps> = ({ dur = 8, ease = "soft", shutter = 0.8, samples = 16, parallax = 1, zoom = 0.02, ...rest }) => (
  <PushSlide dur={dur} ease={ease} shutter={shutter} samples={samples} parallax={parallax} zoom={zoom} {...rest} />
);

/* ------------------------------------------------------------------ curved mask wipe */

export type MaskWipeProps = TransitionBase & {
  /** direction the edge travels; B is revealed behind it */
  direction?: "right" | "left" | "down" | "up";
  /** how far the convex leading edge bulges, in % of the travel axis (Oracle 13.3 s: about 10-14 % of width) */
  bulgePct?: number;
  rimColor?: string;
  rimPx?: number;
};

/** Oracle curved-edge wipe: B appears behind a convex moving edge. Measured: the edge crosses 50 % of the width after 4 frames, 90 % after 9 and 99 % after 11 (30 fps); fitted ease length 14 f (outCubic, RMSE 0.009). With the arc geometry the kit's mid-edge position matches that series best at dur 17 (RMSE 0.025; dur 11 was about twice as fast). Vertical directions give the Odoo "wave rises from below" hand-over. */
export const MaskWipe: React.FC<MaskWipeProps> = ({ a, b, dur = 17, ease = "outCubic", direction = "right", bulgePct = 12, rimColor = C.accent, rimPx = 6 }) => {
  const f = useKitFrame();
  const { width: W, height: H } = useKitSize();
  const p = prog(f, 0, dur - 1, ease);
  const horizontal = direction === "right" || direction === "left";
  const L = horizontal ? W : H; // length of the travel axis
  const M = horizontal ? H : W; // length of the cross axis
  const bulge = (bulgePct / 100) * L;
  const ue = p * (L + bulge);
  // map (u along travel, v across) to screen coordinates
  const map = (u: number, v: number): [number, number] =>
    direction === "right" ? [u, v] : direction === "left" ? [W - u, v] : direction === "down" ? [v, u] : [v, H - u];
  const P = (u: number, v: number) => map(u, v).join(",");
  const d = `M${P(0, 0)} L${P(ue - bulge, 0)} C${P(ue, 0)} ${P(ue, M)} ${P(ue - bulge, M)} L${P(0, M)} Z`;
  const rim = `M${P(ue - bulge, 0)} C${P(ue, 0)} ${P(ue, M)} ${P(ue - bulge, M)}`;
  return (
    <Fill>
      <Fill>{a}</Fill>
      <Fill style={{ clipPath: `path('${d}')` }}>{b}</Fill>
      {rimPx > 0 && p < 0.98 ? (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - p * 0.8 }}>
          <path d={rim} fill="none" stroke={rimColor} strokeWidth={rimPx} />
        </svg>
      ) : null}
    </Fill>
  );
};

/* ------------------------------------------------------------------ shape wipe (skewed parallelogram) */

export type ShapeWipeProps = TransitionBase & {
  /** where the shape opens from, in % of the frame */
  origin?: readonly [number, number];
  /** skew in degrees from vertical (SAP brand shape: about 45) */
  skewDeg?: number;
  /** aspect (width / height) of the shape before skew */
  aspect?: number;
  rimColor?: string;
};

/** SAP opening: a new shot opens through a skewed parallelogram that grows from a point to beyond the frame (3 f at 24 fps). */
export const ShapeWipe: React.FC<ShapeWipeProps> = ({ a, b, dur = 10, ease = "inOut", origin = [50, 50], skewDeg = 45, aspect = 1.4, rimColor = C.accent }) => {
  const f = useKitFrame();
  const { width: W, height: H } = useKitSize();
  const p = prog(f, 0, dur - 1, ease);
  const cx = (origin[0] / 100) * W;
  const cy = (origin[1] / 100) * H;
  const h = logLerp(0.05 * H, 3.2 * H, p); // log space: constant-rate growth, no 'pop'
  const w = h * aspect;
  const sk = Math.tan((skewDeg * Math.PI) / 180) * h * 0.5;
  const pts = [
    [cx - w / 2 + sk, cy - h / 2],
    [cx + w / 2 + sk, cy - h / 2],
    [cx + w / 2 - sk, cy + h / 2],
    [cx - w / 2 - sk, cy + h / 2],
  ];
  const poly = pts.map(([x, y]) => `${x}px ${y}px`).join(", ");
  return (
    <Fill>
      <Fill>{a}</Fill>
      <Fill style={{ clipPath: `polygon(${poly})` }}>{b}</Fill>
      {p < 0.97 ? (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - p }}>
          <polygon points={pts.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke={rimColor} strokeWidth={3} />
        </svg>
      ) : null}
    </Fill>
  );
};

/* ------------------------------------------------------------------ occluder wipe */

export type OccluderWipeProps = TransitionBase & {
  direction?: "right" | "left";
  /** custom foreground object. Default: a soft warm slab (placeholder for a real foreground element). */
  occluder?: React.ReactNode;
  /** slab width as multiple of frame width */
  widthX?: number;
  blurPx?: number;
};

/** Oracle 4.5 s: a foreground object sweeps through frame; the cut is hidden when it covers everything. 10 f, near-constant speed. */
export const OccluderWipe: React.FC<OccluderWipeProps> = ({ a, b, dur = 12, ease = "inOut", direction = "right", occluder, widthX = 1.5, blurPx = 12 }) => {
  const f = useKitFrame();
  const { width: W } = useKitSize();
  const p = prog(f, 0, dur - 1, ease);
  const sw = widthX * W;
  const left = -sw + p * (W + sw);
  const mirror = direction === "left";
  return (
    <Fill>
      <Fill>{p < 0.5 ? a : b}</Fill>
      <div
        style={{
          position: "absolute",
          top: -40,
          bottom: -40,
          width: sw,
          left: mirror ? W - left - sw : left,
          filter: `blur(${blurPx}px)`,
          transform: mirror ? "scaleX(-1)" : undefined,
        }}
      >
        {occluder ?? (
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(100deg, rgba(36,36,34,0) 0%, #2A2926 12%, #3A362F 48%, ${C.accentDeep} 62%, #2A2926 74%, rgba(36,36,34,0) 100%)` }} />
        )}
      </div>
    </Fill>
  );
};

/* ------------------------------------------------------------------ scale-through (lens) */

export type ScaleThroughProps = TransitionBase & {
  /** lens centre in % of frame */
  origin?: readonly [number, number];
  /** starting radius in px */
  r0?: number;
  rimColor?: string;
};

/** Oracle 29.4 s: a lens (magnifier) grows until it fills the frame and the next scene lives inside it. Lens width 17 -> 319 px of 320 in 9 f, close to linear. */
export const ScaleThrough: React.FC<ScaleThroughProps> = ({ a, b, dur = 10, ease = "linear", origin = [58, 42], r0 = 40, rimColor = C.accent }) => {
  const f = useKitFrame();
  const { width: W, height: H } = useKitSize();
  const p = prog(f, 0, dur - 1, ease);
  const ox = (origin[0] / 100) * W;
  const oy = (origin[1] / 100) * H;
  const rMax = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 8;
  const r = lerp(r0, rMax, p);
  return (
    <Fill>
      <Fill style={{ transform: `scale(${1 + 0.1 * p})`, transformOrigin: `${origin[0]}% ${origin[1]}%` }}>{a}</Fill>
      <Fill style={{ clipPath: `circle(${r}px at ${ox}px ${oy}px)` }}>
        <Fill style={{ transform: `scale(${0.88 + 0.12 * p})`, transformOrigin: `${origin[0]}% ${origin[1]}%` }}>{b}</Fill>
      </Fill>
      {p < 0.96 ? (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - p }}>
          <circle cx={ox} cy={oy} r={r} fill="none" stroke={rimColor} strokeWidth={5} />
        </svg>
      ) : null}
    </Fill>
  );
};

/* ------------------------------------------------------------------ shared-element morph (tile -> screen) */

export type ShareElementMorphProps = TransitionBase & {
  /** source tile in % of frame: x, y, w, h */
  rect: { x: number; y: number; w: number; h: number };
  radiusPx?: number;
};

/** Odoo 103 s (tile -> product page), 45.3 s (list -> invoice): a tile on A expands into B. B is clipped by a rounded rect that grows to the frame. */
export const ShareElementMorph: React.FC<ShareElementMorphProps> = ({ a, b, rect, dur = 14, ease = "out", radiusPx = 18 }) => {
  const f = useKitFrame();
  const { width: W, height: H } = useKitSize();
  const p = prog(f, 0, dur - 1, ease);
  const l = lerp((rect.x / 100) * W, 0, p);
  const t = lerp((rect.y / 100) * H, 0, p);
  const r = lerp(W - ((rect.x + rect.w) / 100) * W, 0, p);
  const bt = lerp(H - ((rect.y + rect.h) / 100) * H, 0, p);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  return (
    <Fill>
      <Fill style={{ transform: `scale(${1 + 0.05 * p})`, transformOrigin: `${cx}% ${cy}%`, opacity: 1 - 0.3 * p }}>{a}</Fill>
      <Fill style={{ clipPath: `inset(${t}px ${r}px ${bt}px ${l}px round ${radiusPx * (1 - p)}px)`, boxShadow: "0 30px 80px rgba(0,0,0,0.35)" }}>
        <Fill style={{ transform: `scale(${0.9 + 0.1 * p})`, transformOrigin: `${cx}% ${cy}%` }}>{b}</Fill>
      </Fill>
    </Fill>
  );
};

/* ------------------------------------------------------------------ drop flash (light leak) */

export type DropFlashProps = TransitionBase & {
  /** white-overlay opacity per source frame, starting at the cut. Default = SAP 7.4 s measured at 24 fps: the cut comes first, the flash starts 1-2 frames later,
   *  luma 107 -> 235 -> 91 gives alpha .51 .20 .86 .71 .74 .00 */
  curve?: number[];
  /** ms per curve sample (41.7 = one 24 fps frame) */
  stepMs?: number;
  /** index in the curve at which the picture swaps. 0 = the cut is the first frame (motion-reel rule); raise it to hide the cut under the peak */
  swapIdx?: number;
  color?: string;
};

/** SAP warm flash: hard cut, then 1-2 frames later a light-leak onset and a double-peak overexposure, 5-6 frames (200-250 ms), on the NEW shot. */
export const DropFlash: React.FC<DropFlashProps> = ({ a, b, curve = [0, 0, 0.51, 0.2, 0.86, 0.71, 0.74, 0, 0], stepMs = 41.7, swapIdx = 0, color = "#FFE9C8" }) => {
  const f = useKitFrame();
  const { fps } = useKitSize();
  const i = Math.floor(((f / fps) * 1000) / stepMs);
  const alpha = i < 0 ? 0 : curve[Math.min(i, curve.length - 1)];
  const leakCurve = [0, 0, 0.9, 0.6, 0.25, 0.1, 0, 0, 0];
  const leak = leakCurve[Math.min(Math.max(i, 0), leakCurve.length - 1)];
  return (
    <Fill>
      <Fill>{i >= swapIdx ? b : a}</Fill>
      <Fill style={{ background: `linear-gradient(90deg, rgba(255,140,30,${leak}) 0%, rgba(255,190,100,${leak * 0.6}) 35%, rgba(255,190,100,0) 70%)`, mixBlendMode: "screen" }} />
      <Fill style={{ background: color, opacity: alpha }} />
    </Fill>
  );
};

/* ------------------------------------------------------------------ dip / dissolve */

export type DipProps = TransitionBase & {
  color?: string;
  /** frames held on solid colour between out and in */
  hold?: number;
  /** fraction of dur spent going out (Oracle end dip: ~1.0, the logo arrives on the held card) */
  outFraction?: number;
};

/** Oracle 50.2 s: footage darkens over 17 f into a solid card; the card holds. Best fit is linear (RMSE 0.039 against 0.083 for ease-in); the last three steps are larger (-8, -9, -13), so 'in' is a stylised alternative. */
export const Dip: React.FC<DipProps> = ({ a, b, dur = 18, ease = "linear", color = C.stage, hold = 2, outFraction = 0.6 }) => {
  const f = useKitFrame();
  const last = dur - 1; // the last rendered frame of a transition window is dur - 1, so every ramp must reach 1 there
  const out = Math.max(1, last * outFraction);
  const into = Math.max(1, last - out - hold);
  const p1 = prog(f, 0, out, ease);
  const p2 = prog(f, out + hold, into, "out");
  return (
    <Fill>
      <Fill>{a}</Fill>
      <Fill style={{ background: color, opacity: p1 }} />
      {f >= out + hold ? <Fill style={{ opacity: p2 }}>{b}</Fill> : null}
    </Fill>
  );
};

/** Plain cross-dissolve with optional blur bridge (Emil: blur masks the two-object look of a crossfade). */
export const Dissolve: React.FC<TransitionBase & { blurPx?: number }> = ({ a, b, dur = 8, ease = "inOut", blurPx = 0 }) => {
  const f = useKitFrame();
  const p = prog(f, 0, dur - 1, ease);
  const bell = Math.sin(Math.PI * p);
  return (
    <Fill>
      <Fill style={{ filter: `blur(${blurPx * bell}px)` }}>{a}</Fill>
      <Fill style={{ opacity: p, filter: `blur(${blurPx * bell}px)` }}>{b}</Fill>
    </Fill>
  );
};
