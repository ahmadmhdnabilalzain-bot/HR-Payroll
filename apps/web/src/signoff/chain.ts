/**
 * The sign-off chain, as a small pure machine (LEDGER 24bf). Read by
 * the pay run and by Other payments, so one set of rules covers both.
 *
 * A chain is an ordered list of seats. The first prepares, the last
 * gives the final sign-off, any in between check. Rules:
 * - a step needs every earlier step done, and a seat that fits;
 * - each step is a different person from every earlier step;
 * - a step is taken back only by the person who took it, only while
 *   it is the latest step, and never once the money has moved on
 *   (`locked`: the pay file is issued, or the payment is paid).
 */
export type Seat = "hr" | "finance" | "gm";

export type ChainId = "hr-finance-gm" | "hr-gm";

export const CHAIN_IDS: readonly ChainId[] = ["hr-finance-gm", "hr-gm"];

/** The default: HR prepares, Finance checks, the General Manager signs. */
export const DEFAULT_CHAIN: ChainId = "hr-finance-gm";

export const CHAINS: Readonly<Record<ChainId, readonly Seat[]>> = {
  "hr-finance-gm": ["hr", "finance", "gm"],
  "hr-gm": ["hr", "gm"],
};

export const isChainId = (x: unknown): x is ChainId =>
  typeof x === "string" && (CHAIN_IDS as readonly string[]).includes(x);

export interface Signed {
  by: string;
  /** ISO date or date-time; the demo's own clock. */
  on: string;
}

/** One entry per step of the chain; null while the step is not done. */
export type Signs = readonly (Signed | null)[];

export type ChainWhy =
  | "not-next" | "wrong-seat" | "same-person" | "done" | "not-yours"
  | "not-latest" | "locked" | "nothing-to-take-back";

/** The step waiting now: the first not done, or null when all are. */
export function nextStep(signs: Signs): number | null {
  const i = signs.findIndex((x) => x === null);
  return i < 0 ? null : i;
}

/** True when every step is done. */
export const complete = (signs: Signs): boolean => nextStep(signs) === null;

/** Why `person`, sitting at `seat`, may not take `step` now. */
export function whyNotSign(chain: ChainId, signs: Signs, step: number,
  person: string, seat: Seat | null): ChainWhy | null {
  const seats = CHAINS[chain];
  if (signs[step] !== null && signs[step] !== undefined) return "done";
  if (step !== nextStep(signs)) return "not-next";
  if (seat === null || seats[step] !== seat) return "wrong-seat";
  if (signs.slice(0, step).some((x) => x?.by === person)) {
    return "same-person";
  }
  return null;
}

/** Why `person` may not take back the step, or null when they may. */
export function whyNotUndo(signs: Signs, step: number, person: string,
  locked: boolean): ChainWhy | null {
  const mine = signs[step];
  if (mine === null || mine === undefined) return "nothing-to-take-back";
  if (mine.by !== person) return "not-yours";
  const last = signs.reduce((a, x, i) => x === null ? a : i, -1);
  if (step !== last) return "not-latest";
  return locked ? "locked" : null;
}

/** A step's state for a screen. */
export type StepState = "done" | "now" | "later";

export function stateOf(signs: Signs, step: number): StepState {
  if (signs[step] !== null && signs[step] !== undefined) return "done";
  return step === nextStep(signs) ? "now" : "later";
}

/** The person each step was taken by (null where not yet done). */
export const signers = (signs: Signs): string[] =>
  signs.flatMap((x) => x === null ? [] : [x.by]);
