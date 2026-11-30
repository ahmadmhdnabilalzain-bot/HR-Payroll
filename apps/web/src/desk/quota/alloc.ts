/**
 * Sharing a whole number of fils by weights, with no float and no
 * fil lost: every person gets the rounded-down share, and the fils
 * left over go one each to the largest remainders (ties go to the
 * lower id, so the answer never depends on the order of the list).
 * The shares add up to the target exactly.
 */
export interface Weighted { id: string; weight: number }

export interface Allocated {
  id: string;
  weight: number;
  /** target x weight / total weight, rounded down. */
  base: bigint;
  /** The part of that division that was rounded away, as a numerator
   * over the total weight. */
  remainder: bigint;
  /** 0 or 1 fil from the largest-remainder rule. */
  extra: bigint;
  share: bigint;
}

export function allocate(target: bigint, items: readonly Weighted[])
  : Allocated[] {
  const total = items.reduce((n, x) => n + BigInt(x.weight), 0n);
  const rows = items.map((x): Allocated => {
    const w = BigInt(x.weight);
    const top = total === 0n ? 0n : target * w;
    const base = total === 0n ? 0n : top / total;
    return { id: x.id, weight: x.weight, base,
      remainder: total === 0n ? 0n : top % total, extra: 0n,
      share: base };
  });
  const left = total === 0n ? 0n
    : target - rows.reduce((n, r) => n + r.base, 0n);
  const order = [...rows].sort((a, b) =>
    a.remainder === b.remainder ? a.id.localeCompare(b.id)
      : a.remainder > b.remainder ? -1 : 1);
  for (let i = 0; i < Number(left); i++) {
    const r = order[i]!;
    r.extra = 1n;
    r.share = r.base + 1n;
  }
  return rows;
}

/** Whole dirhams and up to two decimals ("1250000.5"), as fils, or
 * null. Text in, bigint out: no float is ever made. */
export function parseFils(text: string): bigint | null {
  const m = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(
    text.trim().replace(/[,\s]/g, ""));
  if (m === null) return null;
  const n = BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0") ||
    "0");
  return n > 0n ? n : null;
}
