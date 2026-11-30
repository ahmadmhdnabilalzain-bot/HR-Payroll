import React, { createContext, useContext } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FONT, NUMS, easeInOut, easeOut, easeUI, fmt, prog, lerp } from "../theme";
import { useTone } from "./scene";

/** Hide-amounts state for rebuilt product UI. */
export const HideCtx = createContext<number>(0); // 0..1 masking progress

/** Words rise out of a mask, staggered. `start` in scene frames. */
export const Words: React.FC<{
  text: string; start: number; span?: number; size: number; weight?: number; color?: string;
  lh?: number; track?: string; style?: React.CSSProperties; align?: "left" | "center";
}> = ({ text, start, span = 24, size, weight = 400, color, lh = 1.08, track = "-0.02em", style, align = "left" }) => {
  const frame = useCurrentFrame();
  const tone = useTone();
  const words = text.split(" ");
  const n = words.length;
  return (
    <div style={{ fontFamily: FONT, fontSize: size, fontWeight: weight, color: color ?? tone.ink, lineHeight: lh, letterSpacing: track,
      display: "flex", flexWrap: "wrap", columnGap: size * 0.26, justifyContent: align === "center" ? "center" : "flex-start", ...style }}>
      {words.map((w, i) => {
        const t = prog(frame, start + (n > 1 ? (i / (n - 1)) * span : 0), 22, easeOut);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: size * 0.12, marginBottom: -size * 0.12 }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - t) * 108}%)`, opacity: Math.min(1, t * 2.2) }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

/** A hairline that draws from the left (or centre) over time. */
export const Hairline: React.FC<{
  start: number; dur?: number; width: number; weight?: number; color?: string; fromCenter?: boolean; style?: React.CSSProperties; dashed?: boolean;
}> = ({ start, dur = 30, width, weight = 1, color, fromCenter, style, dashed }) => {
  const frame = useCurrentFrame();
  const tone = useTone();
  const t = prog(frame, start, dur, easeOut);
  const c = color ?? tone.ink;
  return (
    <div style={{ width, height: weight, position: "relative", ...style }}>
      <div style={{ position: "absolute", top: 0, height: weight,
        left: fromCenter ? `${(1 - t) * 50}%` : 0, width: `${t * 100}%`,
        background: dashed ? `repeating-linear-gradient(90deg, ${c} 0 8px, transparent 8px 14px)` : c }} />
    </div>
  );
};

/** Money: whole part, grey decimals (as in the product), masked when Hide amounts is on. */
export const Amt: React.FC<{ v: number; size: number; weight?: number; cur?: boolean; sign?: boolean; color?: string; decColor?: string; curSize?: number }> = ({
  v, size, weight = 400, cur = true, sign, color, decColor, curSize,
}) => {
  const hide = useContext(HideCtx);
  const tone = useTone();
  const s = fmt(Math.abs(v));
  const [whole, dec] = s.split(".");
  const neg = v < 0;
  const masked = hide > 0.5;
  const w = masked ? whole.replace(/\d/g, "•") : whole;
  const d = masked ? "••" : dec;
  return (
    <span style={{ fontFamily: FONT, fontFeatureSettings: NUMS, fontSize: size, fontWeight: weight, color: color ?? tone.ink, whiteSpace: "nowrap", display: "inline-flex", alignItems: "baseline" }}>
      {cur && <span style={{ fontSize: curSize ?? (size <= 13 ? 12 : size <= 15 ? 13 : size <= 17 ? 15 : size <= 22 ? 17 : size <= 28 ? 22 : size * 0.4), fontWeight: 400, color: tone.ink2, marginRight: size * 0.14 }}>AED</span>}
      <span style={masked ? { fontSize: "0.7em", letterSpacing: "0.14em", alignSelf: "center" } : undefined}>{neg ? "−" : sign ? "+" : ""}{w}</span>
      <span style={{ color: decColor ?? tone.ink3, ...(masked ? { fontSize: "0.7em", letterSpacing: "0.14em", alignSelf: "center" } : {}) }}>.{d}</span>
    </span>
  );
};

/** Rolling number: counts from 0 to `to` with ease-out, finishes at `start+dur`. */
export const Roll: React.FC<{ to: number; start: number; dur: number; size: number; weight?: number; cur?: boolean; color?: string; decColor?: string }> = ({
  to, start, dur, size, weight = 300, cur = true, color, decColor,
}) => {
  const frame = useCurrentFrame();
  const t = prog(frame, start, dur, easeOut);
  return <Amt v={Math.round(to * t * 100) / 100} size={size} weight={weight} cur={cur} color={color} decColor={decColor} />;
};

/** Fade + rise for a block. */
export const Rise: React.FC<{ start: number; dur?: number; dy?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  start, dur = 20, dy = 14, children, style,
}) => {
  const frame = useCurrentFrame();
  const t = prog(frame, start, dur, easeUI);
  return <div style={{ opacity: t, transform: `translateY(${(1 - t) * dy}px)`, ...style }}>{children}</div>;
};

/** A design-size plane (w x h) scaled into the frame, with a camera push and parallax offset. */
export const Plane: React.FC<{
  w: number; h: number; scale: number; fx?: number; fy?: number; // focus point in plane px
  x?: number; y?: number; // screen position of plane centre
  children: React.ReactNode; style?: React.CSSProperties;
}> = ({ w, h, scale, fx, fy, x = 960, y = 540, children, style }) => {
  const ox = fx ?? w / 2, oy = fy ?? h / 2;
  // keep the focus point at the plane's screen centre position as we scale
  const tx = x - w / 2 + (w / 2 - ox) * scale * 0, ty = y - h / 2;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: `${ox}px ${oy}px`,
      transform: `translate(${tx}px, ${ty}px) scale(${scale})`, ...style }}>{children}</div>
  );
};

/** Camera: positions a design-size plane so that (fx,fy) in plane px lands at (sx,sy) on screen at the given scale. */
export function camera(w: number, h: number, scale: number, fx: number, fy: number, sx = 960, sy = 540): React.CSSProperties {
  return {
    position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0",
    transform: `translate(${sx - fx * scale}px, ${sy - fy * scale}px) scale(${scale})`,
  };
}

export { lerp };

export type CamKey = { f: number; s: number; x: number; y: number };

/** Camera path over a design-size plane: eased scale and focus point between keys. Returns the plane style. */
export function useCam(w: number, h: number, keys: CamKey[], sx = 960, sy = 540): React.CSSProperties {
  const frame = useCurrentFrame();
  const fr = keys.map((k) => k.f);
  const opt = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOut } as const;
  const sc = interpolate(frame, fr, keys.map((k) => k.s), opt);
  const fx = interpolate(frame, fr, keys.map((k) => k.x), opt);
  const fy = interpolate(frame, fr, keys.map((k) => k.y), opt);
  return camera(w, h, sc, fx, fy, sx, sy);
}

/** Frames at which items spoken in one line begin, weighted by text length. */
export function splitStarts(start: number, dur: number, texts: string[]): number[] {
  const wts = texts.map((t) => t.length + 3);
  const tot = wts.reduce((a, b) => a + b, 0);
  let acc = 0;
  return wts.map((w) => { const f = start + Math.round((acc / tot) * dur); acc += w; return f; });
}
