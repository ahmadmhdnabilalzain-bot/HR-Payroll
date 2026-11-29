import { fils, mulDiv, type Fils } from "@payroll/engine";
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
 * Leave salary in advance (LEDGER 24cf, from the owner's 24cc ruling).
 * Before a planned vacation an employee asks for an advance of salary,
 * like a loan request. The client's chain signs it off (HR checks, then
 * Finance and the General Manager as the client sets), within the
 * limits the client sets. Once signed off it becomes a pay effect: the
 * pay run recovers it in instalments from the month the policy names
 * (payfx, kind "advance"), never by editing a payslip. Any payment of
 * the advance itself is not a payroll: it carries "Not a payroll" and
 * its own record (24ba); it never changes the month's totals.
 *
 * Every limit is a client setting held in the state (`AdvPolicy`), with
 * starting values; none is a number in the rules below. Money is whole
 * fils in a safe integer, checked on the way in.
 */
export type RecoveryStart = "after-return" | "next-run";
export const RECOVERY_STARTS: readonly RecoveryStart[] = ["after-return",
  "next-run"];

export interface AdvPolicy {
  chain: ChainId;
  /** The most that may be asked, as a percent of one month's basic.
   * 0 means this limit is off. */
  maxPctBasic: number;
  /** The most that may be asked, in fils. 0 means no such limit. */
  maxAmount: number;
  /** Whole days between the request and the first day away. */
  minNoticeDays: number;
  /** The most instalments the advance may be recovered over. */
  maxRecoveryMonths: number;
  recovery: RecoveryStart;
  /** A person repaying a loan or an advance asks again when it is
   * repaid. */
  blockIfLoan: boolean;
}

/** The starting values a client edits; they are the client's to set. */
export const ADV_START: AdvPolicy = { chain: DEFAULT_CHAIN,
  maxPctBasic: 100, maxAmount: 0, minNoticeDays: 14,
  maxRecoveryMonths: 3, recovery: "after-return", blockIfLoan: true };

export type AdvState = "waiting" | "signed-off" | "paid" | "declined" |
  "withdrawn";

export interface LeaveAdvance {
  id: string;
  employeeId: string;
  by: string;
  on: string;
  /** The planned vacation, ISO dates. */
  from: string;
  to: string;
  /** Whole fils. */
  amount: number;
  /** Instalments it is recovered over. */
  months: number;
  reason: string;
  /** Fixed when it is sent: a later setting does not move it. */
  chain: ChainId;
  /** The limit that applied, in fils (0: none). */
  cap: number;
  /** "2026-11": the first pay month it is recovered in. */
  firstMonth: string;
  /** One entry per step of the chain; step 0 is HR's check. */
  signs: (Signed | null)[];
  declined: (Signed & { reason: string; step: number }) | null;
  withdrawn: Signed | null;
  paid: (Signed & { ref: string }) | null;
}

export interface PolicyLog extends Signed { seq: number }

export interface LeaveAdvSlice {
  leaveAdv: { policy: AdvPolicy; items: LeaveAdvance[]; seq: number;
    log: PolicyLog[] };
}

export const LEAVEADV_INITIAL: LeaveAdvSlice = { leaveAdv: {
  policy: ADV_START, items: [], seq: 1, log: [] } };

export const MAX_REASON = 300;

export function stateOf(a: LeaveAdvance): AdvState {
  if (a.withdrawn !== null) return "withdrawn";
  if (a.declined !== null) return "declined";
  if (a.paid !== null) return "paid";
  return complete(a.signs) ? "signed-off" : "waiting";
}

/** The seat the next step waits for, or null when none does. */
export function waitingSeat(a: LeaveAdvance): Seat | null {
  if (stateOf(a) !== "waiting") return null;
  const n = nextStep(a.signs);
  return n === null ? null : CHAINS[a.chain][n] ?? null;
}

/** The last pay month ("2027-02") an advance is recovered in. */
export function lastMonthOf(a: Pick<LeaveAdvance, "firstMonth" |
  "months">): string {
  const [y = 0, m = 1] = a.firstMonth.split("-").map(Number);
  const n = y * 12 + (m - 1) + a.months - 1;
  return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, "0")}`;
}

/** Still counts against a new request: waiting, signed off, or paid
 * and not yet recovered in full (its last month is not past). */
export function isOpen(a: LeaveAdvance, nextRun: string): boolean {
  const st = stateOf(a);
  if (st === "waiting" || st === "signed-off") return true;
  return st === "paid" && lastMonthOf(a) >= nextRun;
}

export const blankSigns = (chain: ChainId): (Signed | null)[] =>
  CHAINS[chain].map(() => null);

// ---------------------------------------------------------------
// Dates and limits
// ---------------------------------------------------------------

const DAY = 86_400_000;
const utc = (iso: string): number =>
  Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
export const isIsoDay = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s));
export const daysBetween = (a: string, b: string): number =>
  Math.round((utc(b) - utc(a)) / DAY);
export const addDay = (iso: string, n: number): string =>
  new Date(utc(iso) + n * DAY).toISOString().slice(0, 10);

/** The most the person may ask for, in fils; 0 when no limit applies.
 * With both limits set the smaller is the cap. */
export function capOf(p: Pick<AdvPolicy, "maxPctBasic" | "maxAmount">,
  basic: number): number {
  const byPct = p.maxPctBasic > 0
    ? Number(mulDiv(fils(BigInt(basic)), BigInt(p.maxPctBasic), 100n,
      "DOWN")) : 0;
  if (byPct > 0 && p.maxAmount > 0) return Math.min(byPct, p.maxAmount);
  return byPct > 0 ? byPct : p.maxAmount;
}

/** The pay month ("2026-11") the first instalment falls in. It is never
 * earlier than the next run, so a recovery is always in a later run
 * than the one being prepared. */
export function firstMonthOf(p: Pick<AdvPolicy, "recovery">, to: string,
  nextRun: string): string {
  if (p.recovery === "next-run") return nextRun;
  const back = addDay(to, 1).slice(0, 7);
  return back > nextRun ? back : nextRun;
}

export type AdvWhy =
  | "bad-amount" | "over-cap" | "bad-dates" | "short-notice"
  | "bad-months" | "open-one" | "open-loan" | "long-reason"
  | "not-yourself" | "bad-month";

export interface AdvInput {
  employeeId: string;
  from: string;
  to: string;
  amount: number;
  months: number;
  reason: string;
}

/** What a request must meet, from the client's own settings. */
export function whyNotRequest(i: AdvInput, p: AdvPolicy, ctx: {
  today: string; cap: number; openOne: boolean; openLoan: boolean;
  nextRun: string }): AdvWhy | null {
  if (!isFils(i.amount) || i.amount === 0) return "bad-amount";
  if (ctx.cap > 0 && i.amount > ctx.cap) return "over-cap";
  if (!isIsoDay(i.from) || !isIsoDay(i.to) || i.to < i.from) {
    return "bad-dates";
  }
  if (daysBetween(ctx.today, i.from) < p.minNoticeDays) {
    return "short-notice";
  }
  if (!Number.isInteger(i.months) || i.months < 1 ||
    i.months > p.maxRecoveryMonths) return "bad-months";
  if (ctx.openOne) return "open-one";
  if (p.blockIfLoan && ctx.openLoan) return "open-loan";
  return i.reason.length > MAX_REASON ? "long-reason" : null;
}

export type PolicyWhy = "bad-pct" | "bad-amount" | "bad-notice" |
  "bad-months" | "bad-chain" | "bad-recovery";

export function whyNotPolicy(p: AdvPolicy): PolicyWhy | null {
  if (!Number.isInteger(p.maxPctBasic) || p.maxPctBasic < 0 ||
    p.maxPctBasic > 1000) return "bad-pct";
  if (!isFils(p.maxAmount)) return "bad-amount";
  if (!Number.isInteger(p.minNoticeDays) || p.minNoticeDays < 0 ||
    p.minNoticeDays > 365) return "bad-notice";
  if (!Number.isInteger(p.maxRecoveryMonths) || p.maxRecoveryMonths < 1 ||
    p.maxRecoveryMonths > 24) return "bad-months";
  if (!isChainId(p.chain)) return "bad-chain";
  return RECOVERY_STARTS.includes(p.recovery) ? null : "bad-recovery";
}

// ---------------------------------------------------------------
// What the pay run carries
// ---------------------------------------------------------------

export interface AdvEffect {
  id: string;
  employeeId: string;
  /** Each instalment, rounded half up like a loan's. */
  instalment: Fils;
  months: number;
  principal: Fils;
  firstMonth: string;
}

/**
 * The advances the next run recovers: signed off (paid or not), not
 * withdrawn, and whose first month has come. The run's own deduction
 * limits still apply to each instalment, so a smaller one is taken and
 * the rest is deferred by the engine, never lost.
 */
export function effectsOf(items: readonly LeaveAdvance[],
  nextRun: string): AdvEffect[] {
  return items.filter((a) => {
    const st = stateOf(a);
    return (st === "signed-off" || st === "paid") &&
      a.firstMonth <= nextRun;
  }).map((a): AdvEffect => ({ id: a.id, employeeId: a.employeeId,
    instalment: mulDiv(fils(BigInt(a.amount)), 1n, BigInt(a.months),
      "HALF_UP"), months: a.months, principal: fils(BigInt(a.amount)),
    firstMonth: a.firstMonth }));
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

/** "November 2026" as "2026-11"; "" when it is not a month. */
export function monthKeyOf(text: string): string {
  const [name = "", year = ""] = text.trim().split(/\s+/);
  const i = MONTHS.indexOf(name);
  return i < 0 || !/^\d{4}$/.test(year) ? ""
    : `${year}-${String(i + 1).padStart(2, "0")}`;
}
