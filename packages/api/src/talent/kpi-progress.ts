import { parseDecimal } from "./decimal";

/**
 * Linear KPI progress clamped to 0..100 (Ruling 28). Pure; bigint
 * throughout. A flat or backwards target gives 100 when met, else 0.
 */
export function kpiProgress(k: { baseline: string; target: string;
  direction: "increase" | "decrease" }, current: string | null)
  : number | null {
  if (current === null) return null;
  const base = parseDecimal(k.baseline);
  const target = parseDecimal(k.target);
  const cur = parseDecimal(current);
  const up = k.direction === "increase";
  const num = up ? cur - base : base - cur;
  const den = up ? target - base : base - target;
  if (den <= 0n) {
    const met = up ? cur >= target : cur <= target;
    return met ? 100 : 0;
  }
  const p = (num * 100n) / den;
  return Number(p < 0n ? 0n : p > 100n ? 100n : p);
}

/** Floor of the mean progress of active key results; null if none. */
export function objectiveProgress(krs: { status: string;
  progress: number | null }[]): number | null {
  const ps = krs.filter((k) => k.status === "active" && k.progress !== null)
    .map((k) => k.progress!);
  if (ps.length === 0) return null;
  return Math.floor(ps.reduce((a, b) => a + b, 0) / ps.length);
}
