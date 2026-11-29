/**
 * OKR maths, pure: progress of a key result, weighted means, the
 * expected line of a cycle and the alignment roll-up. Percentages are
 * compared as whole numbers (floor), exactly as the Goals page does, so
 * a key result linked to a KPI reads the same on both pages.
 */

/** Points under the expected line before a key result is behind. */
export const SLACK_POINTS = 10;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** Whole percent of a 0..1 share (a small nudge guards float noise). */
export const pctOf = (share: number): number =>
  Math.floor(share * 100 + 1e-9);

/**
 * (current - start) / (target - start), kept between 0 and 1. Works
 * for a "down" metric (start above target). When start equals target
 * the key result is 1 once current has reached it, else 0.
 */
export function krProgress(start: number, target: number,
  current: number): number {
  if (target === start) {
    return (target >= start ? current >= target : current <= target)
      ? 1 : 0;
  }
  return clamp01((current - start) / (target - start));
}

export interface Weighted {
  value: number;
  weight: number;
}

/**
 * The mean of values by relative weight (weights need not add to 100).
 * Zero or negative weights count for nothing; if no weight is left the
 * plain mean is used; an empty list is 0.
 */
export function weightedMean(items: readonly Weighted[]): number {
  if (items.length === 0) return 0;
  const w = items.map((x) => Math.max(0, x.weight));
  const sum = w.reduce((a, b) => a + b, 0);
  if (sum === 0) {
    return items.reduce((a, x) => a + x.value, 0) / items.length;
  }
  return items.reduce((a, x, i) => a + x.value * w[i]!, 0) / sum;
}

const dayNo = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86400000;

/** Whole days from one ISO date to another (negative when earlier). */
export const daysBetween = (from: string, to: string): number =>
  dayNo(to) - dayNo(from);

/**
 * Where a cycle should be on a date: a straight line from its start
 * (0) to its end (1). Before the start 0, after the end 1.
 */
export function expectedProgress(cycle: { start: string; end: string },
  on: string): number {
  const span = daysBetween(cycle.start, cycle.end);
  return span <= 0 ? 1 : clamp01(daysBetween(cycle.start, on) / span);
}

/** Behind: more than SLACK_POINTS under the expected line. */
export const isBehind = (progress: number, expected: number): boolean =>
  pctOf(progress) < pctOf(expected) - SLACK_POINTS;

/**
 * The alignment roll-up. A leaf (no aligned child) rolls up to its own
 * measured progress; an objective with children rolls up to the mean of
 * its children's roll-ups by their weights. A guard stops a loop.
 */
export function rollup(id: string, childrenOf: (id: string) => string[],
  weightOf: (id: string) => number, own: (id: string) => number,
  seen: ReadonlySet<string> = new Set()): number {
  const kids = childrenOf(id).filter((k) => !seen.has(k));
  if (kids.length === 0) return own(id);
  const next = new Set(seen).add(id);
  return weightedMean(kids.map((k) => ({ weight: weightOf(k),
    value: rollup(k, childrenOf, weightOf, own, next) })));
}
