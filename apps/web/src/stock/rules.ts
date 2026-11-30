import { isFils, MAX_FILS, type Fils, type Movement, type Position }
  from "./model";

/**
 * Valuation: weighted average cost, in whole fils.
 *
 * - Stock in adds quantity and value (units times the unit cost); the
 *   average cost is recalculated from what is on hand, every time.
 * - Stock out leaves at the average cost: the value of `q` of `n` units
 *   on hand is value times q over n, ROUND HALF UP to the fil. Taking
 *   the last unit takes every fil that is left, so a rounding remainder
 *   never stays behind with no stock under it.
 * - Value never goes below zero: an out can only take what is there.
 *
 * Round half up: a half fil goes up to the next whole fil (for amounts
 * that are never negative, which is every amount here).
 */
export const ROUNDING = "round half up";

/** `num / den` rounded half up, for num >= 0 and den > 0. */
export const roundHalfUp = (num: bigint, den: bigint): bigint =>
  (2n * num + den) / (2n * den);

export const EMPTY: Position = { qty: 0, value: 0 };

/** The average cost of one unit on hand, rounded half up; 0 if none. */
export const avgCost = (p: Position): Fils => p.qty === 0 ? 0
  : Number(roundHalfUp(BigInt(p.value), BigInt(p.qty)));

/** Units times a unit cost, or null when it is not a valid value. */
export function lineValue(qty: number, unitCost: Fils): Fils | null {
  const v = BigInt(qty) * BigInt(unitCost);
  return v > BigInt(MAX_FILS) ? null : Number(v);
}

/** The cost of taking `qty` out at the average; null: not enough. */
export function outValue(p: Position, qty: number): Fils | null {
  if (qty > p.qty || qty < 1) return null;
  if (qty === p.qty) return p.value;
  return Number(roundHalfUp(BigInt(p.value) * BigInt(qty),
    BigInt(p.qty)));
}

/** What is on hand after a recorded movement. Pure. */
export const apply = (p: Position, m: Pick<Movement, "qty" | "dir" |
  "value">): Position => ({ qty: p.qty + m.dir * m.qty,
  value: p.value + m.dir * m.value });

/** Is a position one the books can hold (no negative, no orphan value)? */
export const sound = (p: Position): boolean => p.qty >= 0 &&
  isFils(p.value) && (p.qty > 0 || p.value === 0);
