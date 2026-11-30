import React from "react";
import { Img, staticFile } from "remotion";
import { C, FONT, logLerp, lerp, prog, useKitFrame, type EaseSpec } from "../kit";

/**
 * ZoomWindow: a rounded window onto a real product capture. The camera is a pure function of the
 * kit frame: it moves from focus f0 at zoom z0 to focus f1 at zoom z1 over [start, start+dur].
 * Zoom is in log space. Focus is the top-left corner of the visible region of the capture, as 0..1 fractions (x, y).
 * Nothing is redrawn: the pixels are the product's own.
 */
export type ZoomWindowProps = {
  src: string;
  /** window box in px of the 1920x1080 frame (centre x, y; size w, h) */
  x: number;
  y: number;
  w: number;
  h: number;
  /** image height / width (1440x900 capture = 0.625) */
  aspect?: number;
  f0: readonly [number, number];
  f1?: readonly [number, number];
  z0?: number;
  z1?: number;
  start?: number;
  dur?: number;
  ease?: EaseSpec;
  radius?: number;
  elevation?: number;
  /** thin browser bar above the window (decorative, no text) */
  bar?: boolean;
  /** extra opacity 0..1 (for the scene's own entrance) */
  opacity?: number;
  /** y offset in px (entrance rise) */
  rise?: number;
};

const shadow = (e: number) =>
  [
    `0 ${1 + 3 * e}px ${2 + 4 * e}px rgba(0,0,0,0.35)`,
    `0 ${8 + 22 * e}px ${18 + 40 * e}px rgba(0,0,0,${0.28 + 0.12 * e})`,
    `0 ${30 + 70 * e}px ${60 + 120 * e}px rgba(0,0,0,${0.3 + 0.15 * e})`,
  ].join(", ");

export const ZoomWindow: React.FC<ZoomWindowProps> = ({
  src, x, y, w, h, aspect = 0.625, f0, f1 = f0, z0 = 1, z1 = z0, start = 0, dur = 90, ease = "soft",
  radius = 14, elevation = 0.7, bar = false, opacity = 1, rise = 0,
}) => {
  const f = useKitFrame();
  const p = prog(f, start, dur, ease);
  const z = logLerp(z0, z1, p);
  const fx = lerp(f0[0], f1[0], p);
  const fy = lerp(f0[1], f1[1], p);
  // image drawn at cover-width: width = w * z (z >= 1 keeps it covering the window width)
  const iw = w * z;
  const ih = iw * aspect;
  // keep the image covering the window (a window taller than the scaled image gets extra zoom)
  const cover = Math.max(1, h / ih);
  const IW = iw * cover;
  const IH = ih * cover;
  // (fx, fy) is the top-left corner of the visible region, as fractions of the capture
  const left = Math.min(0, Math.max(w - IW, -fx * IW));
  const top = Math.min(0, Math.max(h - IH, -fy * IH));
  const barH = bar ? 26 : 0;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - (h + barH) / 2 + rise, width: w, height: h + barH, opacity }}>
      <div style={{ width: "100%", height: "100%", borderRadius: radius, boxShadow: shadow(elevation) }}>
        <div style={{ width: "100%", height: "100%", borderRadius: radius, overflow: "hidden", background: C.paper, position: "relative" }}>
          {bar && (
            <div style={{ height: barH, background: C.paper3, display: "flex", alignItems: "center", gap: 7, paddingLeft: 12 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 9, height: 9, borderRadius: 5, background: C.line }} />
              ))}
            </div>
          )}
          <div style={{ position: "absolute", left: 0, top: barH, width: w, height: h, overflow: "hidden" }}>
            <Img src={staticFile(`cap/${src}.png`)} style={{ position: "absolute", left, top, width: IW, height: IH, maxWidth: "none" }} />
          </div>
        </div>
      </div>
    </div>
  );
};

/** Small mono-weight label for the corner: states that the data is fictional. */
export const SampleTag: React.FC<{ color?: string }> = ({ color = C.onStage2 }) => (
  <div style={{ position: "absolute", right: 56, bottom: 38, fontFamily: FONT, fontSize: 22, color, letterSpacing: 0.2 }}>
    Sample data · Zarqan Demo Bank
  </div>
);

export const MODULES = [
  "People", "Documents", "Leave", "Attendance", "Expenses", "Hiring", "Operations", "Payroll", "Explain", "Salary file", "Sign-off", "Ledger",
  "Reports", "Privacy", "UAE workforce", "Devices",
] as const;

/** The film's one line: a hairline with a tick per module; the current one is lit in the accent. */
export const Ribbon: React.FC<{ index: number; dark?: boolean }> = ({ index, dark = true }) => {
  const f = useKitFrame();
  const n = MODULES.length;
  const x0 = 120;
  const x1 = 1800;
  const lit = dark ? C.accent : C.accentDeep;
  const base = dark ? C.stageLine : C.line;
  const p = prog(f, 4, 18, "out");
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, pointerEvents: "none", opacity: p }}>
      <div style={{ position: "absolute", left: x0, top: 1004, width: x1 - x0, height: 2, background: base }} />
      <div style={{ position: "absolute", left: x0, top: 1004, width: ((x1 - x0) * (index + 0.5)) / n, height: 2, background: lit }} />
      {MODULES.map((m, i) => (
        <div key={m} style={{ position: "absolute", left: x0 + ((x1 - x0) * (i + 0.5)) / n - 1, top: i === index ? 996 : 1000, width: 3, height: i === index ? 18 : 10, background: i <= index ? lit : base }} />
      ))}
      <div style={{ position: "absolute", left: x0, top: 1026, fontFamily: FONT, fontSize: 22, color: dark ? C.onStage2 : C.ink3 }}>
        {String(index + 1).padStart(2, "0")} / {n}
      </div>
    </div>
  );
};
