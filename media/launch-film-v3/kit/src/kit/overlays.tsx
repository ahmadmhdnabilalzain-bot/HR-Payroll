import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FONT } from "./theme";
import { EaseSpec, lerp, prog, useKitFrame, useKitSize } from "./time";

/* ------------------------------------------------------------------ SliceReveal */

export type SliceRevealProps = {
  children: React.ReactNode;
  start?: number;
  dur?: number;
  ease?: EaseSpec;
  /** angle of the slice edge in degrees from vertical */
  angleDeg?: number;
  /** slice colour (SAP: navy slab; here: stage) */
  color?: string;
  /** where the edge stops, as % of frame width measured from the left at mid-height */
  stopAtPct?: number;
  /** content slides left by this many px under the slice while it closes (crops the wordmark) */
  cropShiftPx?: number;
  accent?: string;
};

/** SAP 63.5 s: a diagonal slab sweeps in from the right and crops the wordmark to its tail ("Sapphire" -> "phire"). 7 f at 24 fps. */
export const SliceReveal: React.FC<SliceRevealProps> = ({ children, start = 0, dur = 8, ease = "out", angleDeg = 28, color = C.stage2, stopAtPct = 62, cropShiftPx = 160, accent = C.accent }) => {
  const f = useKitFrame();
  const { width: W, height: H } = useKitSize();
  const p = prog(f, start, dur, ease);
  const skew = Math.tan((angleDeg * Math.PI) / 180) * H;
  const edgeMid = lerp(W + skew, (stopAtPct / 100) * W, p);
  const topX = edgeMid + skew / 2;
  const botX = edgeMid - skew / 2;
  const poly = `${topX}px 0px, ${W}px 0px, ${W}px ${H}px, ${botX}px ${H}px`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${-cropShiftPx * p}px)` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: color, clipPath: `polygon(${poly})` }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <line x1={topX} y1={0} x2={botX} y2={H} stroke={accent} strokeWidth={4} opacity={p > 0 && p < 1 ? 1 - p * 0.7 : 0.3} />
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ WordmarkSlideOut */

export type WordmarkSlideOutProps = {
  mark?: React.ReactNode;
  text?: string;
  start?: number;
  /** ms between letters */
  staggerMs?: number;
  durMs?: number;
  ease?: EaseSpec;
  sizePct?: number;
  color?: string;
};

/** Odoo 142.9 s: the logotype slides out from behind the ring mark, letter by letter. The ring sits above the letters, so they emerge from behind it. */
export const WordmarkSlideOut: React.FC<WordmarkSlideOutProps> = ({ mark, text = "ubinFlow", start = 0, staggerMs = 40, durMs = 460, ease = "out", sizePct = 13, color = C.onStage }) => {
  const f = useKitFrame();
  const { height, fps } = useKitSize();
  const size = (sizePct / 100) * height;
  const letters = Array.from(text);
  const adv = size * 0.56; // average advance per letter (display weight); the last frame is exact because p -> 1
  const markEl =
    mark ?? (
      <div style={{ width: size * 1.22, height: size * 1.22, borderRadius: size * 0.3, background: C.paper, color: C.ink, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: size * 0.9, fontFamily: FONT }}>M</div>
    );
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "row", display: "flex", fontFamily: FONT, fontSize: size, color }}>
      <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
        <div style={{ position: "relative", zIndex: 2 }}>{markEl}</div>
        <div style={{ display: "flex", marginLeft: size * 0.12, zIndex: 1, clipPath: "inset(-10% -10% -10% 0)" }}>
          {letters.map((ch, i) => {
            const p = prog(f, start + (i * staggerMs * fps) / 1000, (durMs * fps) / 1000, ease);
            const dx = -(i * adv + size * 0.5) * (1 - p);
            return (
              <span key={i} style={{ display: "inline-block", transform: `translateX(${dx}px)`, opacity: p > 0 ? 1 : 0, fontWeight: i >= 4 ? 600 : 500 }}>
                {ch}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ LowerThird */

export const LowerThird: React.FC<{ name: string; title?: string; start?: number; x?: number; y?: number; width?: number; accent?: string }> = ({ name, title, start = 0, x = 120, y = 820, width = 640, accent = C.accent }) => {
  const f = useKitFrame();
  const line = prog(f, start, 3, "out"); // 1 px line draws first
  const box = prog(f, start + 3, 6, "out"); // then the bar fills (SAP: line -> full bar in ~8 f)
  const text = prog(f, start + 8, 8, "out");
  const h = lerp(3, 96, box);
  return (
    <div style={{ position: "absolute", left: x, top: y, width, height: 96 }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: width * line, height: h, background: C.stage2, borderBottom: `3px solid ${accent}`, overflow: "hidden", boxShadow: "0 12px 30px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 28, background: accent, clipPath: "polygon(0 0, 100% 0, 40% 100%, 0 100%)" }} />
        <div style={{ position: "absolute", left: 48, top: 14, fontFamily: FONT, opacity: text, transform: `translateX(${(1 - text) * -14}px)` }}>
          <div style={{ fontSize: 30, fontWeight: 600, color: C.onStage }}>{name}</div>
          {title ? <div style={{ fontSize: 18, color: C.onStage2, marginTop: 2 }}>{title}</div> : null}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ DimCallout */

export const DimCallout: React.FC<{ at: number; keys?: string[]; to?: number; label?: string; children?: React.ReactNode }> = ({ at, keys = ["Ctrl", "K"], to = 0.24, label = "Search anything", children }) => {
  const f = useKitFrame();
  const on = f >= at;
  const chip = prog(f, at, 5, "out");
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ background: "#000", opacity: on ? 1 - to : 0 }} />
      {on ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", display: "flex", flexDirection: "column", gap: 24, fontFamily: FONT }}>
          <div style={{ display: "flex", gap: 14, transform: `scale(${0.92 + 0.08 * chip})`, opacity: chip }}>
            {keys.map((k) => (
              <div key={k} style={{ minWidth: 96, height: 96, padding: "0 24px", borderRadius: 18, background: C.paper, color: C.ink, fontSize: 44, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 0 #BDB9AD, 0 24px 50px rgba(0,0,0,0.5)" }}>
                {k}
              </div>
            ))}
          </div>
          <div style={{ color: C.onStage, fontSize: 30, opacity: chip }}>{label}</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
