import React, { createContext, useContext } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Everything in the kit is a pure function of a "kit frame": the Remotion frame plus an
 * offset. Offsets come from <FrameShift> (scene continues across a transition window) and
 * from <ShutterBlur> (sub-frame samples). No CSS transitions, no clocks, no randomness.
 */
const OffsetCtx = createContext(0);

export const useKitFrame = (): number => useCurrentFrame() + useContext(OffsetCtx);

export const FrameShift: React.FC<{ by: number; children: React.ReactNode }> = ({ by, children }) => {
  const parent = useContext(OffsetCtx);
  return <OffsetCtx.Provider value={parent + by}>{children}</OffsetCtx.Provider>;
};

/** Internal: used by ShutterBlur to add a fractional sub-frame offset. */
export const SubFrame: React.FC<{ by: number; children: React.ReactNode }> = FrameShift;

export const useKitSize = () => {
  const { width, height, fps } = useVideoConfig();
  return { width, height, fps };
};

/**
 * Easing specs. Every preset names the measurement it comes from (see study/TRANSITIONS.md).
 *  out     expo-like decay: Oracle curved wipe edge (steps shrink x0.78 per frame), Odoo slide-in B52
 *  outSoft slightly longer tail for camera and type
 *  in      accelerating: Oracle end dip (luma steps -2 .. -13)
 *  inOut   symmetric: lens scale-through (width grows near-linearly 17 -> 319 px in 9 f)
 *  linear  doc scroll (Odoo B09, near-linear with soft ends) and slow camera pushes
 *  whip    fast start, long tail: Odoo whips B07/B40 (best-fit family, not a single curve)
 */
export type EaseSpec =
  | "linear"
  | "out"
  | "outSoft"
  | "in"
  | "inOut"
  | "whip"
  | readonly [number, number, number, number]
  | ((t: number) => number);

const PRESETS: Record<string, (t: number) => number> = {
  linear: (t) => t,
  out: Easing.bezier(0.16, 1, 0.3, 1),
  outSoft: Easing.bezier(0.22, 1, 0.36, 1),
  in: Easing.bezier(0.55, 0, 0.9, 0.45),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  whip: Easing.bezier(0.3, 0.7, 0.1, 1),
};

export const resolveEase = (e: EaseSpec | undefined, fallback: EaseSpec = "out"): ((t: number) => number) => {
  const s = e ?? fallback;
  if (typeof s === "function") return s;
  if (typeof s === "string") return PRESETS[s];
  return Easing.bezier(s[0], s[1], s[2], s[3]);
};

/** 0..1 progress of `frame` between start and start+dur (frames), eased and clamped. */
export const prog = (frame: number, start: number, dur: number, ease: EaseSpec = "out"): number => {
  const e = resolveEase(ease);
  return e(interpolate(frame, [start, start + Math.max(1e-6, dur)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Zoom in log space: constant-rate dolly. a * (b / a) ** p. A linear scale lerp lingers big. */
export const logLerp = (a: number, b: number, p: number) => a * Math.pow(b / a, p);
export const ms = (milliseconds: number, fps: number) => (milliseconds / 1000) * fps;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
