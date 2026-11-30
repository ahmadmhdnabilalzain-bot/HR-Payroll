import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "./theme";
import { logLerp, useKitFrame, useKitSize } from "./time";

/** Dark stage: flat ink with a soft top light. `light` 0..1 raises the pool of light behind the subject. */
export const Stage: React.FC<{ light?: number; tone?: "stage" | "paper"; children?: React.ReactNode }> = ({
  light = 0.5,
  tone = "stage",
  children,
}) => {
  const paper = tone === "paper";
  return (
    <AbsoluteFill style={{ backgroundColor: paper ? C.paper : C.stage }}>
      <AbsoluteFill
        style={{
          background: paper
            ? `radial-gradient(1400px 800px at 50% 35%, #FFFFFF 0%, ${C.paper} 60%, ${C.paper2} 100%)`
            : `radial-gradient(1300px 760px at 50% 30%, rgba(255,246,230,${0.1 * light + 0.02}) 0%, rgba(255,246,230,0) 70%)`,
        }}
      />
      {children}
    </AbsoluteFill>
  );
};

/**
 * Static dither overlay: breaks 8-bit banding in the dark radial gradient. Mount ONCE at the top of the composition,
 * above every scene and transition (the same pixels every frame, so it never shimmers). Putting it inside each Stage
 * lost it (or changed it) inside transformed/blurred transition layers and caused a 5-6 level pop at every join.
 */
export const Dither: React.FC<{ opacity?: number }> = ({ opacity = 0.035 }) => (
  <AbsoluteFill style={{ backgroundImage: NOISE, backgroundSize: "512px 512px", opacity, pointerEvents: "none" }} />
);

const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.4 -0.45'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

export type DepthShadowProps = {
  /** 0..1. 0 sits on the surface, 1 floats high. Animate it to lift a card. */
  elevation?: number;
  radius?: number;
  /** contact shadow ellipse under the object (reads as distance to the ground) */
  ground?: boolean;
  style?: React.CSSProperties;
  children: React.ReactNode;
};

/** Layered shadow: tight key, medium body, long ambient. Three layers read as depth, one big blur does not. */
export const DepthShadow: React.FC<DepthShadowProps> = ({ elevation = 0.5, radius = 18, ground = true, style, children }) => {
  const e = Math.max(0, Math.min(1, elevation));
  const sh = [
    `0 ${1 + 3 * e}px ${2 + 4 * e}px rgba(0,0,0,${0.35})`,
    `0 ${8 + 22 * e}px ${18 + 40 * e}px rgba(0,0,0,${0.28 + 0.12 * e})`,
    `0 ${30 + 70 * e}px ${60 + 120 * e}px rgba(0,0,0,${0.3 + 0.15 * e})`,
  ].join(", ");
  return (
    <div style={{ position: "relative", ...style }}>
      {ground ? (
        <div
          style={{
            position: "absolute",
            left: "8%",
            right: "8%",
            bottom: `${-34 - 40 * e}px`,
            height: 60,
            background: `radial-gradient(ellipse at center, rgba(0,0,0,${0.5 - 0.15 * e}) 0%, rgba(0,0,0,0) 70%)`,
            filter: `blur(${8 + 10 * e}px)`,
          }}
        />
      ) : null}
      <div style={{ position: "relative", borderRadius: radius, boxShadow: sh }}>{children}</div>
    </div>
  );
};

export type CameraPushProps = {
  /** push rate in percent scale per second. Measured: Oracle/SAP/Odoo hold shots sit near 0-3 %/s; hero pushes 4-8 %/s. */
  ratePctPerSec?: number;
  startScale?: number;
  /** drift in percent of width/height per second [x, y]. Parallax-free drift keeps the frame alive. */
  driftPctPerSec?: readonly [number, number];
  /** transform origin in percent */
  origin?: readonly [number, number];
  /** kit frame at which the move starts */
  startFrame?: number;
  /** push eases in over this many frames so it never starts with a pop (0 = constant rate from the first frame) */
  easeInFrames?: number;
  children: React.ReactNode;
};

/** Slow constant-rate dolly in log space (scale = s0 * (1+r)^t), with optional drift. */
export const CameraPush: React.FC<CameraPushProps> = ({
  ratePctPerSec = 4,
  startScale = 1,
  driftPctPerSec = [0, 0],
  origin = [50, 50],
  startFrame = 0,
  easeInFrames = 12,
  children,
}) => {
  const f = useKitFrame();
  const { width, height, fps } = useKitSize();
  const tRaw = Math.max(0, f - startFrame) / fps;
  // velocity ramps 0 -> 1 over k seconds; position is its integral, so the push never starts with a pop
  const k = easeInFrames / fps;
  const t = k > 0 && tRaw < k ? (tRaw * tRaw) / (2 * k) : tRaw - k / 2;
  const scale = logLerp(startScale, startScale * (1 + ratePctPerSec / 100), t);
  const dx = (driftPctPerSec[0] / 100) * width * t;
  const dy = (driftPctPerSec[1] / 100) * height * t;
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: `${origin[0]}% ${origin[1]}%`, transform: `translate(${dx}px, ${dy}px) scale(${scale})` }}>
      {children}
    </div>
  );
};
