import type { CompactBatch, DayPause } from "./agent-evidence";

/**
 * The demo agent's simulated activity: deterministic from a text seed
 * (a person, a date and a minute), never random. Runs of active
 * minutes broken by short idle runs; paused minutes are "-" (the
 * agent sends nothing while paused).
 */

/** FNV-1a, 32 bit: a text to a seed. */
export function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** mulberry32: a small seeded generator in [0, 1). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const inPause = (m: number, ps: readonly DayPause[]) =>
  ps.some((p) => m >= p.from && (p.to === null || m < p.to));

/**
 * `count` minutes from `fromMinute`: "1" active, "0" idle, "-" paused.
 * `idleShare` near 0.5 gives a mostly idle day (for the flag).
 */
export function simulateBatch(seed: string, fromMinute: number,
  count: number, pauses: readonly DayPause[], idleShare = 0.15)
  : CompactBatch {
  const next = seeded(seedOf(seed));
  let bits = "";
  let run = 0;
  let active = true;
  for (let i = 0; i < count; i++) {
    const m = fromMinute + i;
    if (inPause(m, pauses)) { bits += "-"; continue; }
    if (run <= 0) {
      active = next() >= idleShare;
      run = active ? 6 + Math.floor(next() * 30)
        : 1 + Math.floor(next() * 8 * (idleShare / 0.15));
    }
    bits += active ? "1" : "0";
    run--;
  }
  return { fromMinute, bits };
}

/** The `n` working days before `asOf` (UAE weekend Saturday and
 * Sunday), oldest first. */
export function workingDaysBefore(asOf: string, n: number): string[] {
  const out: string[] = [];
  let t = Date.parse(`${asOf}T00:00:00Z`);
  while (out.length < n) {
    t -= 86_400_000;
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6) {
      out.unshift(new Date(t).toISOString().slice(0, 10));
    }
  }
  return out;
}

/** A whole stretch in batches of `size` minutes (the last may be short). */
export function simulateSpan(seed: string, from: number, to: number,
  pauses: readonly DayPause[], size: number, idleShare?: number)
  : CompactBatch[] {
  const out: CompactBatch[] = [];
  for (let m = from; m < to; m += size) {
    out.push(simulateBatch(`${seed}|${m}`, m, Math.min(size, to - m),
      pauses, idleShare));
  }
  return out;
}
