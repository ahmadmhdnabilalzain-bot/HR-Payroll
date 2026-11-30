import { fils, loanLimitOf, mulDiv, type Fils } from "@payroll/engine";
import {
  CHAINS,
  DEFAULT_CHAIN,
  complete,
  isChainId,
  nextStep,
  type ChainId,
  type Seat,
  type Signed,
} from "../payrun/flow/chain";
import { isFils } from "../payrun/flow/model";

/**
 * A loan the employee asks for from the portal (LEDGER 24da row 30).
 * The limit is the client's own policy, never a legal figure: a share
 * of the person's accrued gratuity (the engine's figure on the day the
 * request is sent), a fixed most, or both (the smaller wins). With no
 * part set, or nothing accrued and no fixed most, the limit is "not
 * computed" and no request can be sent. The client's chain signs it
 * off (HR checks, then Finance and the General Manager as set); once
 * signed off the pay run recovers it in instalments (payfx), and the
 * payment of the loan itself is a record, not a payroll.
 */
export interface LoanPolicy {
  chain: ChainId;
  /** Whole percent of the accrued gratuity; 0 turns it off. */
  pctOfGratuity: number;
  /** Fils; 0 turns it off. */
  maxAmount: number;
  /** The most instalments a loan is recovered over. */
  maxMonths: number;
  /** A person repaying a loan or an advance asks again once repaid. */
  blockIfLoan: boolean;
}

/**
 * The starting values of the demo company's own policy (fictional,
 * the client's to set). Status: client policy, not a rule-pack value.
 */
export const LOAN_START: LoanPolicy = { chain: DEFAULT_CHAIN,
  pctOfGratuity: 50, maxAmount: 0, maxMonths: 12, blockIfLoan: true };

export const POLICY_STATUS = "client-policy" as const;

export type LoanState = "waiting" | "signed-off" | "paid" | "declined" |
  "withdrawn";

export interface LoanAsk {
  id: string;
  employeeId: string;
  by: string;
  on: string;
  /** Whole fils. */
  amount: number;
  months: number;
  reason: string;
  /** Fixed when sent: a later setting does not move them. */
  chain: ChainId;
  /** The accrued gratuity the limit was taken from (fils), or null. */
  accrued: number | null;
  /** The limit that applied (fils). */
  limit: number;
  /** "2026-11": the first pay month it is recovered in. */
  firstMonth: string;
  signs: (Signed | null)[];
  declined: (Signed & { reason: string; step: number }) | null;
  withdrawn: Signed | null;
  paid: (Signed & { ref: string }) | null;
}

export interface PolicyLog extends Signed { seq: number }

export interface LoanAskSlice {
  loanAsk: { policy: LoanPolicy; items: LoanAsk[]; seq: number;
    log: PolicyLog[] };
}

export const LOANASK_INITIAL: LoanAskSlice = { loanAsk: {
  policy: LOAN_START, items: [], seq: 1, log: [] } };

export const MAX_REASON = 300;

export function stateOf(a: LoanAsk): LoanState {
  if (a.withdrawn !== null) return "withdrawn";
  if (a.declined !== null) return "declined";
  if (a.paid !== null) return "paid";
  return complete(a.signs) ? "signed-off" : "waiting";
}

export function waitingSeat(a: LoanAsk): Seat | null {
  if (stateOf(a) !== "waiting") return null;
  const n = nextStep(a.signs);
  return n === null ? null : CHAINS[a.chain][n] ?? null;
}

export const blankSigns = (chain: ChainId): (Signed | null)[] =>
  CHAINS[chain].map(() => null);

/** The limit in fils, or null when not computed (with the reason). */
export function limitOf(p: LoanPolicy, accrued: number | null)
  : { limit: number | null; basis: string; reason: string } {
  const l = loanLimitOf(accrued === null ? null : BigInt(accrued),
    { pctOfGratuity: p.pctOfGratuity, maxAmount: BigInt(p.maxAmount) });
  return { limit: l.limit === null ? null : Number(l.limit),
    basis: l.basis, reason: l.reason };
}

/** The last pay month ("2027-09") a loan is recovered in. */
export function lastMonthOf(a: Pick<LoanAsk, "firstMonth" | "months">)
  : string {
  const [y = 0, m = 1] = a.firstMonth.split("-").map(Number);
  const n = y * 12 + (m - 1) + a.months - 1;
  return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, "0")}`;
}

/** Still counts against a new request. */
export function isOpen(a: LoanAsk, nextRun: string): boolean {
  const st = stateOf(a);
  if (st === "waiting" || st === "signed-off") return true;
  return st === "paid" && lastMonthOf(a) >= nextRun;
}

export type LoanWhy = "bad-amount" | "no-limit" | "over-limit" |
  "bad-months" | "open-one" | "open-loan" | "long-reason";

export interface LoanInput {
  employeeId: string;
  amount: number;
  months: number;
  reason: string;
}

/** What a request must meet, from the client's own settings. */
export function whyNotRequest(i: LoanInput, p: LoanPolicy, ctx: {
  limit: number | null; openOne: boolean; openLoan: boolean })
  : LoanWhy | null {
  if (!isFils(i.amount) || i.amount === 0) return "bad-amount";
  if (ctx.limit === null) return "no-limit";
  if (i.amount > ctx.limit) return "over-limit";
  if (!Number.isInteger(i.months) || i.months < 1 ||
    i.months > p.maxMonths) return "bad-months";
  if (ctx.openOne) return "open-one";
  if (p.blockIfLoan && ctx.openLoan) return "open-loan";
  return i.reason.length > MAX_REASON ? "long-reason" : null;
}

export type PolicyWhy = "bad-pct" | "bad-amount" | "bad-months" |
  "bad-chain";

export function whyNotPolicy(p: LoanPolicy): PolicyWhy | null {
  if (!Number.isInteger(p.pctOfGratuity) || p.pctOfGratuity < 0 ||
    p.pctOfGratuity > 100) return "bad-pct";
  if (!isFils(p.maxAmount)) return "bad-amount";
  if (!Number.isInteger(p.maxMonths) || p.maxMonths < 1 ||
    p.maxMonths > 60) return "bad-months";
  return isChainId(p.chain) ? null : "bad-chain";
}

export interface LoanEffect {
  id: string;
  employeeId: string;
  instalment: Fils;
  months: number;
  principal: Fils;
}

/** The loans the next run recovers: signed off (paid or not). */
export function effectsOf(items: readonly LoanAsk[], nextRun: string)
  : LoanEffect[] {
  return items.filter((a) => {
    const st = stateOf(a);
    return (st === "signed-off" || st === "paid") &&
      a.firstMonth <= nextRun;
  }).map((a) => ({ id: a.id, employeeId: a.employeeId,
    instalment: mulDiv(fils(BigInt(a.amount)), 1n, BigInt(a.months),
      "HALF_UP"), months: a.months, principal: fils(BigInt(a.amount)) }));
}
