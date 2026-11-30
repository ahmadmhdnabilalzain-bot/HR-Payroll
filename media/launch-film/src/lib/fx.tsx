import React from "react";
import { interpolate, spring } from "remotion";
import { FONT, NUMS, easeInOut, easeOut, easeUI, prog } from "../theme";
import type { Word } from "./scene";

/** Highly damped spring, 0..1. Used for UI elements (no overshoot, a soft settle). */
export const sp = (f: number, start: number, o: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  spring({ frame: f - start, fps: 30, config: { damping: o.damping ?? 26, stiffness: o.stiffness ?? 150, mass: o.mass ?? 1 } });

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Kinetic type built word by word on the voice timing. Each word rises out of a mask and comes into focus. */
export const KWords: React.FC<{
  words: Word[]; display?: string[]; f: number; size: number; weight?: number; color?: string | ((i: number) => string);
  track?: string; lh?: number; lead?: number; blur?: number; align?: "left" | "center"; style?: React.CSSProperties; gap?: number; dur?: number;
}> = ({ words, display, f, size, weight = 300, color = "#fff", track = "-0.03em", lh = 1.08, lead = 4, blur = 9, align = "left", style, gap = 0.26, dur = 20 }) => {
  const shown = display ?? words.map((w) => w.w);
  return (
    <div style={{ fontFamily: FONT, fontSize: size, fontWeight: weight, lineHeight: lh, letterSpacing: track, display: "flex", flexWrap: "wrap",
      columnGap: size * gap, justifyContent: align === "center" ? "center" : "flex-start", ...style }}>
      {shown.map((txt, i) => {
        const w = words[Math.min(i, words.length - 1)];
        const t = prog(f, w.s - lead, dur, easeOut);
        const c = typeof color === "function" ? color(i) : color;
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: size * 0.16, marginBottom: -size * 0.16, paddingTop: size * 0.06, marginTop: -size * 0.06 }}>
            <span style={{ display: "inline-block", color: c, transform: `translateY(${(1 - t) * 104}%)`, opacity: clamp01(t * 3), filter: t < 0.98 ? `blur(${(1 - t) * blur}px)` : undefined }}>{txt}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Hairline grid plane. `x`,`y` is the parallax offset; faded to the centre with a radial mask. */
export const Grid: React.FC<{ color: string; x?: number; y?: number; step?: number; blur?: number; op?: number; mask?: boolean }> = ({ color, x = 0, y = 0, step = 120, blur = 0, op = 1, mask = true }) => (
  <div style={{ position: "absolute", inset: -step, opacity: op, filter: blur ? `blur(${blur}px)` : undefined,
    backgroundImage: `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
    backgroundSize: `${step}px ${step}px`, backgroundPosition: `${((x % step) + step) % step}px ${((y % step) + step) % step}px`,
    WebkitMaskImage: mask ? "radial-gradient(ellipse 70% 70% at 50% 50%, #000 20%, transparent 100%)" : undefined }} />
);

export const Vignette: React.FC<{ strength?: number; color?: string }> = ({ strength = 0.55, color = "0,0,0" }) => (
  <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(ellipse 85% 85% at 50% 50%, rgba(${color},0) 55%, rgba(${color},${strength}) 100%)` }} />
);

/** SVG filter for directional motion blur. Mount once per scene; reference with `filter: url(#id)`. */
export const MBlurDef: React.FC<{ id: string; bx: number; by: number }> = ({ id, bx, by }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feGaussianBlur stdDeviation={`${bx.toFixed(2)} ${by.toFixed(2)}`} />
    </filter>
  </svg>
);

export type Key = { f: number; s: number; x: number; y: number };

/** Camera state at frame f over keys, eased between keys. */
export function camAt(keys: Key[], f: number, ease: (t: number) => number = easeInOut) {
  const fr = keys.map((k) => k.f);
  const opt = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease } as const;
  return {
    s: interpolate(f, fr, keys.map((k) => k.s), opt),
    x: interpolate(f, fr, keys.map((k) => k.x), opt),
    y: interpolate(f, fr, keys.map((k) => k.y), opt),
  };
}

/** Plane style for camera state: world point (x,y) lands at screen (sx,sy). */
export function camStyle(c: { s: number; x: number; y: number }, sx = 960, sy = 540): React.CSSProperties {
  return { position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${sx - c.x * c.s}px, ${sy - c.y * c.s}px) scale(${c.s})` };
}

/** Screen position of a world point under camera state c. */
export const toScreen = (c: { s: number; x: number; y: number }, px: number, py: number, sx = 960, sy = 540) => ({
  x: sx + (px - c.x) * c.s, y: sy + (py - c.y) * c.s,
});

/** Directional blur amounts (px stdDev) from camera motion between f-1 and f. */
export function camBlur(keys: Key[], f: number, k = 0.3, max = 22) {
  const a = camAt(keys, f), b = camAt(keys, f - 1);
  const dx = Math.abs((a.x - b.x) * a.s) + Math.abs(a.s - b.s) * 110;
  const dy = Math.abs((a.y - b.y) * a.s) + Math.abs(a.s - b.s) * 60;
  return { bx: Math.min(max, dx * k), by: Math.min(max * 0.6, dy * k) };
}

/** The money figure, digit by digit: hairline stroke draw, then a left-to-right fill, decimals last. */
export const CHARS = ["9", "3", "3", ",", "7", "3", "0", ".", "9", "4"];
export const Figure: React.FC<{
  size: number; draw: (i: number) => number; fill: (i: number) => number; color: string; decColor: string; aedColor: string; stroke?: number;
  weight?: number; aed?: number;
}> = ({ size, draw, fill, color, decColor, aedColor, stroke = 1.4, weight = 300, aed = 1 }) => {
  const base = size * 0.8637;
  return (
    <div style={{ display: "inline-flex", alignItems: "baseline", fontFamily: FONT, fontSize: size, fontWeight: weight, lineHeight: 1, fontFeatureSettings: NUMS, whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>
      <span style={{ fontSize: size * 0.3, fontWeight: 400, color: aedColor, marginRight: size * 0.14, opacity: aed }}>AED</span>
      {CHARS.map((ch, i) => {
        const dec = i >= 7;
        const col = dec ? decColor : color;
        const d = draw(i), fl = fill(i);
        const L = size * 4.6;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", color: col, opacity: 1 }}>
            <span style={{ opacity: clamp01(fl), color: col }}>{ch}</span>
            <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: d > 0 ? 1 : 0 }}>
              <text x={0} y={base} fontSize={size} fontFamily={FONT} fontWeight={weight} fill="none" stroke={col} strokeWidth={stroke}
                strokeDasharray={L} strokeDashoffset={L * (1 - clamp01(d))} style={{ fontFeatureSettings: NUMS, letterSpacing: "-0.01em", opacity: 1 - clamp01(fl) * 0.85 }}>{ch}</text>
            </svg>
          </span>
        );
      })}
    </div>
  );
};

export { easeOut, easeInOut, easeUI, prog };
