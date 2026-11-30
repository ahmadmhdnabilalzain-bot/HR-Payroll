import { nextStep, type Seat, type Signs } from "../payrun/flow/chain";

/**
 * The sign-off of a prepared return: a preparer, a reviewer, then the
 * General manager. The rules are the shared chain's (payrun/flow/
 * chain.ts): each step needs the earlier ones, a seat that fits, and a
 * person who took no earlier step, so the preparer never reviews or
 * signs off their own return. HR or the Finance officer prepares; the
 * other of the two reviews; only the General manager gives the final
 * sign-off. A step is taken back only by the person who took it, while
 * it is the latest.
 */
export const STEPS = ["prepare", "review", "sign"] as const;
export type Step = (typeof STEPS)[number];

export const SEATS_OF: Readonly<Record<Step, readonly Seat[]>> = {
  prepare: ["hr", "finance"],
  review: ["hr", "finance"],
  sign: ["gm"],
};

export type TaxWhy = "done" | "not-ready" | "wrong-seat" | "same-person" |
  "declined" | "locked" | "not-yours" | "nothing";

/** Why `person` at `seat` may not take the next step, or null. */
export function whyNotStep(signs: Signs, person: string,
  seat: Seat | null, ready: boolean): TaxWhy | null {
  const n = nextStep(signs);
  if (n === null) return "done";
  if (seat === null || !SEATS_OF[STEPS[n]!].includes(seat)) {
    return "wrong-seat";
  }
  if (signs.slice(0, n).some((x) => x?.by === person)) {
    return "same-person";
  }
  if (n === 0 && !ready) return "not-ready";
  return null;
}

/** The latest step taken, or -1. */
export const lastStep = (signs: Signs): number =>
  signs.reduce((a, x, i) => x === null ? a : i, -1);

/** Why `person` may not take back the latest step, or null. */
export function whyNotUndo(signs: Signs, person: string): TaxWhy | null {
  const last = lastStep(signs);
  if (last < 0) return "nothing";
  return signs[last]?.by === person ? null : "not-yours";
}

/** Why `person` may not decline now (send it back), or null. Only the
 * reviewer or the General manager declines, at their own step. */
export function whyNotDecline(signs: Signs, person: string,
  seat: Seat | null): TaxWhy | null {
  const n = nextStep(signs);
  if (n === null) return "done";
  if (n === 0) return "nothing";
  return whyNotStep(signs, person, seat, true);
}

/** The step waiting now, by name, or null when all are done. */
export function stepNow(signs: Signs): Step | null {
  const n = nextStep(signs);
  return n === null ? null : STEPS[n] ?? null;
}
