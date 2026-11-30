/**
 * The one place JS reads a motion token (MOT-12). The names are those
 * of theme/motion.css: --motion-press, -hover, -move, -panel, -hero,
 * -exit, -loop, and --ease-out, --ease-in, --ease-linear.
 *
 * A built page may serve a duration as "160ms", ".16s" or "0.01ms" (a
 * CSS minifier rewrites one into the other), so the unit is always
 * read; a bare number is taken as ms. Nothing else in the app parses
 * a motion token.
 */

/** Fallbacks, the same numbers as theme/motion.css. */
export const MOTION_MS = {
  "--motion-press": 80,
  "--motion-hover": 120,
  "--motion-move": 200,
  "--motion-panel": 240,
  "--motion-hero": 400,
  "--motion-exit": 160,
  "--motion-loop": 1400,
} as const;

export const EASE_OUT = "cubic-bezier(0.2, 0, 0, 1)";
export const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";

const EASES: Readonly<Record<string, string>> = {
  "--ease-out": EASE_OUT,
  "--ease-in": EASE_IN,
  "--ease-linear": "linear",
};

/** A CSS time ("160ms", ".16s", "0.01ms", "200") in ms, else null. */
export function parseMs(value: string): number | null {
  const v = value.trim().toLowerCase();
  const n = parseFloat(v);
  if (!Number.isFinite(n)) return null;
  return v.endsWith("ms") ? n : v.endsWith("s") ? n * 1000 : n;
}

function read(name: string): string {
  if (typeof getComputedStyle !== "function" ||
    typeof document === "undefined") return "";
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name).trim();
}

/** A duration token in ms (the theme's value, else `fallback`). */
export function ms(name: string, fallback?: number): number {
  const fb = fallback ??
    (MOTION_MS as Record<string, number>)[name] ?? 200;
  const n = parseMs(read(name));
  return n === null ? fb : n;
}

/** An easing token (the theme's value, else the shipped curve). */
export function ease(name: string = "--ease-out"): string {
  const v = read(name);
  return v === "" ? EASES[name] ?? EASE_OUT : v;
}
