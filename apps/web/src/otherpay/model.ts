import {
  CHAINS,
  DEFAULT_CHAIN,
  complete,
  nextStep,
  type ChainId,
  type Signed,
  type Signs,
} from "../payrun/flow/chain";
import { isFils } from "../payrun/flow/model";

/**
 * Other payments (LEDGER 24ba, 24bf): anything paid that is not the
 * month's payroll. Always labelled "Not a payroll"; it has its own
 * sign-off chain, its own payment record and its own journals, and it
 * never changes the month's payroll totals or headline figures.
 *
 * Bonus runs, commission statements and leaver settlements keep their
 * own screens (they carry their own figures); this area lists them by
 * type and links to them. What is entered here: a bonus, a commission,
 * a reimbursement and a rectification.
 *
 * Money is whole fils in a safe integer, checked on the way in.
 */
export type OtherType = "bonus" | "commission" | "reimbursement" |
  "rectification";
export const OTHER_TYPES: readonly OtherType[] = ["bonus", "commission",
  "reimbursement", "rectification"];

/** A rectification names why: a line the institution returned, or an
 * error found in a paid run. */
export type Rect = "rejected-line" | "pay-error";
export const RECT_REASONS: readonly Rect[] = ["rejected-line", "pay-error"];

export type OtherState = "draft" | "waiting" | "signed-off" | "paid" |
  "declined";

export interface OtherPayment {
  id: string;
  type: OtherType;
  /** Employee id of the person paid. */
  payee: string;
  /** Whole fils. */
  amount: number;
  /** Why it is paid, in the maker's words. */
  note: string;
  /** Rectification: the month of the run it corrects ("2026-10"). */
  runMonth: string | null;
  /** Rectification of a returned line: the file's line number. */
  line: number | null;
  rect: Rect | null;
  /** The chain it follows, fixed when it is sent. */
  chain: ChainId;
  /** One entry per step of the chain; step 0 is HR sending it. */
  signs: (Signed | null)[];
  declined: (Signed & { reason: string; step: number }) | null;
  paid: (Signed & { ref: string }) | null;
  by: string;
  on: string;
}

/** The payment record of a signed-off bonus run: the run keeps its own
 * screens and chain; it is paid here, as an Other payment of type
 * bonus (LEDGER 24ba), by a named person with the reference given. */
export type RunPaid = Signed & { ref: string };

export interface OtherSlice {
  otherPay: { items: OtherPayment[]; seq: number;
    /** Bonus run id to its payment record (absent in an older story). */
    runsPaid?: Record<string, RunPaid> };
}

export const OTHER_INITIAL: OtherSlice = { otherPay:
  { items: [], seq: 1, runsPaid: {} } };

export const MAX_NOTE = 300;

export function stateOf(p: OtherPayment): OtherState {
  if (p.declined !== null) return "declined";
  if (p.paid !== null) return "paid";
  if (complete(p.signs)) return "signed-off";
  return p.signs[0] === null ? "draft" : "waiting";
}

/** The seat the next step waits for, or null when none does. */
export function waitingSeat(p: OtherPayment): "hr" | "finance" | "gm" |
  null {
  if (p.declined !== null || p.paid !== null) return null;
  const n = nextStep(p.signs);
  return n === null ? null : CHAINS[p.chain][n] ?? null;
}

export const blankSigns = (chain: ChainId): (Signed | null)[] =>
  CHAINS[chain].map(() => null);

/** Fields a person types; ids and signs are made in the reducer. */
export interface OtherInput {
  type: OtherType;
  payee: string;
  amount: number;
  note: string;
  runMonth: string | null;
  line: number | null;
  rect: Rect | null;
}

export type OtherWhy =
  | "bad-type" | "bad-amount" | "need-payee" | "need-note"
  | "need-run" | "need-reason-kind" | "need-line" | "line-not-rejected"
  | "line-amount" | "line-taken" | "not-draft" | "not-found"
  | "need-ref" | "not-signed-off" | "need-decline-reason"
  | "run-not-issued";

/** What a rectification must carry, and the one rule on a returned
 * line: it is the line's own amount, and only one is live for it. */
export function whyNotInput(i: OtherInput, rejected: readonly {
  line: number; fils: number }[], items: readonly OtherPayment[],
selfId: string, runIssued = true): OtherWhy | null {
  if (!OTHER_TYPES.includes(i.type)) return "bad-type";
  if (!isFils(i.amount) || i.amount === 0) return "bad-amount";
  if (i.payee === "") return "need-payee";
  if (i.note.trim().length < 3) return "need-note";
  if (i.type !== "rectification") return null;
  // A rectification changes a run that was paid: before the file is
  // issued the run goes back to draft and is corrected there (24az).
  if (!runIssued) return "run-not-issued";
  if (i.runMonth === null || i.runMonth === "") return "need-run";
  if (i.rect === null || !RECT_REASONS.includes(i.rect)) {
    return "need-reason-kind";
  }
  if (i.rect === "pay-error") return null;
  if (i.line === null) return "need-line";
  const r = rejected.find((x) => x.line === i.line);
  if (r === undefined) return "line-not-rejected";
  if (r.fils !== i.amount) return "line-amount";
  return items.some((x) => x.id !== selfId && x.rect === "rejected-line" &&
    x.line === i.line && x.declined === null) ? "line-taken" : null;
}

export const signsOf = (p: OtherPayment): Signs => p.signs;

export { DEFAULT_CHAIN };
