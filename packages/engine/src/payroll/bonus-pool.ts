import { fils, type Fils } from "../money";

/**
 * Bonus pool drafts, the arithmetic only. A pool is one total in fils,
 * split over envelopes (a department or a grade), and each envelope is
 * split over the people in it. Every split is exact: the parts add up
 * to the whole, the odd fils going to the largest weight (the first of
 * them), and a zero weight gets nothing. Nothing here pays anyone: a
 * draft is a split on paper until it is signed off.
 */

export type PoolRule = "equal" | "rating" | "salary";
export type PoolGroup = "department" | "grade";

export interface PoolPerson {
  id: string;
  /** The envelope the person is in: a department or a grade. */
  group: string;
  /** Zero when the person is not in the split under this rule. */
  weight: bigint;
}

export interface PoolEnvelope {
  group: string;
  /** The amount the group is given: its share of the pool. */
  envelope: Fils;
  people: number;
  weight: bigint;
}

export interface PoolShare {
  employeeId: string;
  group: string;
  amount: Fils;
  weight: bigint;
}

/** The weight a person carries under a rule. Equal: one each. Rating:
 * the mid-year rating, 1 to 5 (none is zero). Salary: monthly basic in
 * fils (none is zero). */
export function poolWeight(rule: PoolRule, p: { rating: number | null;
  basic: bigint | null }): bigint {
  if (rule === "equal") return 1n;
  if (rule === "rating") return p.rating === null || p.rating < 1 ? 0n
    : BigInt(Math.trunc(p.rating));
  return p.basic ?? 0n;
}

/** Split a whole over weights, exactly. The odd fils go to the first of
 * the largest weights. With no weight at all, every part is zero. */
export function splitPool(pool: bigint, weights: readonly bigint[])
  : bigint[] {
  if (pool < 0n) throw new RangeError("pool is negative");
  if (weights.some((w) => w < 0n)) throw new RangeError("weight below 0");
  const total = weights.reduce((n, w) => n + w, 0n);
  if (total === 0n) return weights.map(() => 0n);
  const parts = weights.map((w) => pool * w / total);
  const given = parts.reduce((n, x) => n + x, 0n);
  let top = 0;
  for (let i = 1; i < weights.length; i++) {
    if (weights[i]! > weights[top]!) top = i;
  }
  parts[top] = parts[top]! + (pool - given);
  return parts;
}

/** The pool split into envelopes by group, then each envelope split over
 * its people. The shares add up to the pool exactly. Groups and people
 * are in name order, so the same inputs always give the same split. */
export function poolSplit(input: { pool: bigint;
  people: readonly PoolPerson[] }): {
  envelopes: PoolEnvelope[]; shares: PoolShare[];
} {
  const groups = [...new Set(input.people.map((p) => p.group))].sort();
  const groupWeight = (g: string) => input.people.filter((p) =>
    p.group === g).reduce((n, p) => n + p.weight, 0n);
  const amounts = splitPool(input.pool, groups.map(groupWeight));
  const envelopes: PoolEnvelope[] = [];
  const shares: PoolShare[] = [];
  groups.forEach((g, gi) => {
    const members = input.people.filter((p) => p.group === g)
      .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const env = amounts[gi]!;
    const parts = splitPool(env, members.map((m) => m.weight));
    envelopes.push({ group: g, envelope: fils(env),
      people: members.length, weight: groupWeight(g) });
    members.forEach((m, i) => shares.push({ employeeId: m.id, group: g,
      amount: fils(parts[i]!), weight: m.weight }));
  });
  return { envelopes, shares };
}

export type AdjustResult =
  | { ok: true; amounts: Record<string, Fils> }
  | { ok: false; reason: "not-in-envelope" | "negative" | "total-changed" };

/** A manager's change to one envelope. `current` is the envelope's split
 * as it stands; `changes` names the people whose amounts change. The
 * change is refused when a name is not in the envelope, when an amount
 * is below zero, or when the envelope's total would no longer equal the
 * envelope. Nothing is changed by a refusal. */
export function adjustEnvelope(input: { envelope: bigint;
  members: readonly string[]; current: Readonly<Record<string, bigint>>;
  changes: Readonly<Record<string, bigint>> }): AdjustResult {
  for (const [id, v] of Object.entries(input.changes)) {
    if (!input.members.includes(id)) return { ok: false,
      reason: "not-in-envelope" };
    if (v < 0n) return { ok: false, reason: "negative" };
  }
  const merged: Record<string, Fils> = {};
  let sum = 0n;
  for (const id of input.members) {
    const v = input.changes[id] ?? input.current[id] ?? 0n;
    merged[id] = fils(v);
    sum += v;
  }
  if (sum !== input.envelope) return { ok: false, reason: "total-changed" };
  return { ok: true, amounts: merged };
}
