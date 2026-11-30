import { Easing, interpolate } from "remotion";

/** Tokens copied from the product's concept D (tokens.css). Ink, paper, grey. */
export const PAPER = {
  bg: "#faf9f6", tone: "#f1efe9", tone2: "#e7e4dc", line: "#dcd9d0", lineStrong: "#85817a",
  ink: "#15140f", ink2: "#46443c", ink3: "#66635a", onInk: "#faf9f6",
  warning: "#8a5300", danger: "#b42318", success: "#2d6a4f",
};
export const INK = {
  bg: "#121211", tone: "#1b1b19", tone2: "#262624", line: "#302f2c", lineStrong: "#7d7a72",
  ink: "#f2f0ea", ink2: "#c3c0b6", ink3: "#9a978e", onInk: "#121211",
  warning: "#f0bd5e", danger: "#ff8a7a", success: "#7fbf9c",
};
export type Tone = typeof PAPER;

export const FONT = 'Inter, "Inter Display", system-ui, sans-serif';
export const NUMS = '"tnum" 1, "lnum" 1, "zero" 0';

/** The product's ease (24cr) and a longer, softer ease for display type and camera. */
export const easeUI = Easing.bezier(0.2, 0.7, 0.2, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

export const FPS = 30;
export const sec = (s: number) => Math.round(s * FPS);

/** 0..1 progress between two frames, clamped, with an easing. */
export const prog = (frame: number, start: number, dur: number, e: (t: number) => number = easeOut) =>
  e(interpolate(frame, [start, start + Math.max(1, dur)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** UAE grouping, two decimals. */
export const fmt = (n: number, d = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
