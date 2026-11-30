import { addDays, daysBetween } from "./dates";
import { EngineError } from "./errors";
import { fils, mulDiv, type Fils } from "./money";
import { TraceBuilder } from "./trace";
import type { Traced } from "./trace-types";

/**
 * The money that turns on HOW employment ends (24cd). Pure and sourced
 * to docs/research/2026-11-29-uae-exit-and-termination.md; nothing here
 * says an ending is lawful. Gratuity and unused leave stay in
 * `calculateSettlement` (they do not change with the route, DL Art 51
 * has no exception); this adds only the route's own lines, each one
 * computed, "needs-hr" (the text is silent or the choice is HR's) or
 * "not-computed" (a court, an insurer or a pension law decides).
 */
export const EXIT_ROUTES = ["resignation", "notice", "duty-breach",
  "probation", "closure", "insolvency"] as const;
export type ExitRoute = (typeof EXIT_ROUTES)[number];

/** "note" is information only: it states a reading, never a figure. */
export type DueStatus = "computed" | "needs-hr" | "not-computed" | "note";

/** Who the money goes to; "none" is a line that carries no amount. */
export type DueDirection = "to-employee" | "from-employee" | "none";

export interface RouteDue {
  /** A stable code; the screens map it to words. */
  id: string;
  status: DueStatus;
  direction: DueDirection;
  /** The amount, or null where nothing is worked out. */
  amount: Fils | null;
  /** True when the amount belongs in the settlement total. */
  inTotal: boolean;
  /** The article the line rests on. */
  basis: string;
}

export interface RouteInput {
  route: ExitRoute;
  /**
   * The last wage received, a month: the basic wage plus the cash
   * allowances (DL Art 1 "Wage"; Art 43(2) and 43(4) take the last wage
   * received). It is the FULL wage, not the basic wage that the
   * gratuity uses (Art 51(2), 51(5)). Benefits in kind are not in it.
   */
  lastWageMonthly: Fils;
  /** The notice period the contract holds, in days (Art 43(1)). */
  noticeDays: number;
  /** Days of that period actually worked or paid for. */
  noticeServedDays: number;
  /**
   * The wage month in days. Art 43 gives no divisor, so 30 is an
   * assumption (the gratuity day is basic / 30, LEDGER 24bg) and the
   * result says so: it is an open owner decision, never a quiet default.
   */
  dailyDivisor?: number;
  /**
   * Resignation only. Take the allowance the employee owes from the
   * settlement as an explicit line (owner ruling 24ck, on by default).
   * No lawfulness claim: ER Art 29(1) lists what may be deducted and
   * does not name this allowance, while DL Art 51(7) speaks of "any
   * amounts that are due by law".
   */
  deductOwed?: boolean;
  /**
   * Resignation only. What the deduction may be taken from: the
   * settlement's other lines. When given, the deduction stops there and
   * the rest is shown as a line of its own, never silently dropped.
   */
  deductFrom?: Fils;
  /**
   * Closure and insolvency only. Days of the notice period that HR adds
   * by hand as a payment, with a reason kept by the caller. The text is
   * silent, so nothing is added unless HR asks.
   */
  hrNoticeDays?: number;
}

export interface RouteResult {
  route: ExitRoute;
  dues: RouteDue[];
  /** The sum of the lines that are computed and belong in the total. */
  total: Fils;
  /** Inputs that were assumed, not given by the law. */
  assumptions: string[];
  /** Steps the route asks for before it is used (codes, with basis). */
  steps: { id: string; basis: string }[];
}

/** The wage month in days when none is set: an assumption (24ck). */
export const DEFAULT_DAILY_DIVISOR = 30;
const DEFAULT_DIVISOR = DEFAULT_DAILY_DIVISOR;

/** The warning period the contract may hold: DL Art 43(1). */
export const NOTICE_MIN_DAYS = 30;
export const NOTICE_MAX_DAYS = 90;

/** Is this a notice period Art 43(1) allows (30 to 90 whole days)? */
export const noticeDaysAllowed = (n: number): boolean =>
  Number.isSafeInteger(n) && n >= NOTICE_MIN_DAYS && n <= NOTICE_MAX_DAYS;

/** The notice period of probation (DL Art 9(1)): 14 days in writing. */
export const PROBATION_NOTICE_DAYS = 14;

/**
 * How a day of the notice period shows in the records (24cn): "worked"
 * (attendance logged), "leave" (approved leave), "off" (rest day or
 * public holiday), "absent" (unpaid or unauthorised absence on the
 * record, or a working day inside the attendance record with nothing
 * logged), "no-record" (a day the attendance record does not reach, so
 * no absence is on record for it).
 */
export type NoticeDayKind = "worked" | "leave" | "off" | "absent" |
  "no-record";

export interface NoticeServedInput {
  /** The day the notice began (ISO). */
  start: string;
  /** The last working date (ISO). */
  lastWorking: string;
  /** The notice period owed, in days (the contract's, or 14 in probation). */
  period: number;
  /** What the records say of one day. */
  kindOf(date: string): NoticeDayKind;
}

export interface NoticeServed {
  period: number;
  /** Calendar days from the notice start to the last working date. */
  elapsed: number;
  /** Days served, never more than the period. Derived, never typed. */
  served: number;
  /** The period less the days served (0 when served in full). */
  shortfall: number;
  counts: Record<NoticeDayKind, number>;
}

/**
 * Days of notice served, worked out from the records and nothing else:
 * every calendar day after the notice start up to and including the
 * last working date counts as served unless the records show an
 * absence on it. Same count as the ending on record (start to last day).
 */
export function noticeServed(input: NoticeServedInput): NoticeServed {
  whole(input.period, "period", 0);
  const elapsed = Math.max(0, daysBetween(input.start, input.lastWorking));
  const counts: Record<NoticeDayKind, number> = { worked: 0, leave: 0,
    off: 0, absent: 0, "no-record": 0 };
  for (let i = 1; i <= elapsed; i += 1) {
    counts[input.kindOf(addDays(input.start, i))] += 1;
  }
  const served = Math.min(input.period, elapsed - counts.absent);
  return { period: input.period, elapsed, served,
    shortfall: input.period - served, counts };
}

function whole(n: number, field: string, min: number): void {
  if (!Number.isSafeInteger(n) || n < min) {
    throw new EngineError("INVALID_ROUTE_INPUT",
      `${field} must be a whole number of at least ${min}`,
      { field, value: String(n) });
  }
}

const STEPS: Record<ExitRoute, { id: string; basis: string }[]> = {
  resignation: [{ id: "written-notice", basis: "DL Art 43(1)" }],
  notice: [
    { id: "written-notice", basis: "DL Art 43(1)" },
    { id: "legitimate-reason", basis: "DL Art 42(3), 43(1)" },
    { id: "no-protected-reason", basis: "DL Art 47(1), 46" }],
  "duty-breach": [
    { id: "written-investigation", basis: "DL Art 44" },
    { id: "two-warnings", basis: "DL Art 44(4)" },
    { id: "reasoned-decision", basis: "DL Art 44" }],
  probation: [
    { id: "within-probation", basis: "DL Art 9(1)" },
    { id: "written-notice-14", basis: "DL Art 9(1)" }],
  closure: [{ id: "permanent-closure", basis: "DL Art 42(7)" }],
  insolvency: [{ id: "insolvency-decision", basis: "DL Art 42(8), ER Art 25" }],
};

/**
 * The route's lines. The notice period is a wage the employee is owed
 * while it runs (DL Art 43(2)), so it is ordinary pay and never a
 * settlement line; a line appears only for the part NOT served: the
 * "warning allowance" (Art 43(3)), the wage for the remaining period,
 * paid by whoever ended the contract short.
 */
export function routeDues(input: RouteInput): Traced<RouteResult> {
  whole(input.noticeDays, "noticeDays", 0);
  whole(input.noticeServedDays, "noticeServedDays", 0);
  const div = input.dailyDivisor ?? DEFAULT_DIVISOR;
  whole(div, "dailyDivisor", 1);
  if (input.lastWageMonthly < 0n) {
    throw new EngineError("INVALID_ROUTE_INPUT",
      "lastWageMonthly must not be negative",
      { value: String(input.lastWageMonthly) });
  }
  const period = input.route === "probation" ? PROBATION_NOTICE_DAYS
    : input.noticeDays;
  const left = Math.max(0, period - input.noticeServedDays);
  const allowance = fils(mulDiv(input.lastWageMonthly, BigInt(left),
    BigInt(div), "HALF_UP"));
  const t = new TraceBuilder();
  const assumed = input.dailyDivisor === undefined;
  t.add({ id: "route.allowance", label: "Warning allowance (not served)",
    formula: "last wage / daily divisor x days of the period not served",
    inputs: { route: input.route, lastWageMonthly:
      String(input.lastWageMonthly), period: String(period),
    served: String(input.noticeServedDays), daysLeft: String(left),
    dailyDivisor: `${div}${assumed ? " (assumed, owner to confirm)" : ""}` },
    result: String(allowance), rules: [] });
  if (input.hrNoticeDays !== undefined) {
    whole(input.hrNoticeDays, "hrNoticeDays", 0);
    if (input.hrNoticeDays > input.noticeDays) {
      throw new EngineError("INVALID_ROUTE_INPUT",
        "hrNoticeDays must not be more than the notice period",
        { field: "hrNoticeDays", value: String(input.hrNoticeDays) });
    }
  }
  const hrDays = input.route === "closure" || input.route === "insolvency"
    ? input.hrNoticeDays ?? 0 : 0;
  const hrPay = fils(mulDiv(input.lastWageMonthly, BigInt(hrDays),
    BigInt(div), "HALF_UP"));
  const dues = linesFor(input.route, left, allowance, {
    deductOwed: input.deductOwed ?? true, deductFrom: input.deductFrom,
    hrDays, hrPay });
  if (dues.some((d) => d.id === "allowance-deduction")) {
    t.add({ id: "route.deduction", label: "Allowance taken from the dues",
      formula: "min(allowance owed, dues it is taken from)",
      inputs: { deductFrom: input.deductFrom === undefined ? "no cap"
        : String(input.deductFrom), allowance: String(allowance) },
      result: String(dues.find((d) => d.id === "allowance-deduction")
        ?.amount ?? 0n), rules: [] });
  }
  if (hrDays > 0) {
    t.add({ id: "route.hrnotice", label: "Notice pay added by HR",
      formula: "last wage / daily divisor x days HR adds",
      inputs: { lastWageMonthly: String(input.lastWageMonthly),
        days: String(hrDays), dailyDivisor: String(div) },
      result: String(hrPay), rules: [] });
  }
  const total = fils(dues.filter((d) => d.inTotal && d.amount !== null)
    .reduce((n, d) => n + (d.direction === "from-employee"
      ? -(d.amount ?? 0n) : d.amount ?? 0n), 0n));
  t.add({ id: "route.total", label: "Route lines in the total",
    formula: "lines paid to the employee less lines taken from them",
    inputs: { lines: dues.filter((d) => d.inTotal).map((d) => d.id)
      .join(",") }, result: String(total), rules: [] });
  return { value: { route: input.route, dues, total,
    assumptions: left > 0 && assumed ? ["dailyDivisor"] : [],
    steps: STEPS[input.route] }, trace: t.lines() };
}

const info = (id: string, status: DueStatus, basis: string): RouteDue =>
  ({ id, status, direction: "none", amount: null, inTotal: false, basis });

interface Choices {
  deductOwed: boolean;
  deductFrom: Fils | undefined;
  hrDays: number;
  hrPay: Fils;
}

/**
 * The employee who leaves short owes the allowance (Art 43(3)). It is
 * shown as owed and, when the client has it on, taken from the
 * settlement as a line of its own, capped at what the settlement holds,
 * with the rest shown as still owed.
 */
function owedLines(allowance: Fils, c: Choices): RouteDue[] {
  const owed: RouteDue = { id: "allowance-owed", status: "computed",
    direction: "from-employee", amount: allowance, inTotal: false,
    basis: "DL Art 43(3)" };
  if (!c.deductOwed) return [owed];
  const room = c.deductFrom === undefined ? allowance
    : c.deductFrom < 0n ? 0n : c.deductFrom;
  const taken = fils(allowance < room ? allowance : room);
  const rest = fils(allowance - taken);
  return [owed, { id: "allowance-deduction", status: "computed",
    direction: "from-employee", amount: taken, inTotal: true,
    basis: "DL Art 51(7), ER Art 29(1)" },
  ...(rest === 0n ? [] : [{ id: "allowance-remainder",
    status: "computed" as const, direction: "from-employee" as const,
    amount: rest, inTotal: false, basis: "DL Art 43(3)" }])];
}

function linesFor(route: ExitRoute, left: number, allowance: Fils,
  c: Choices): RouteDue[] {
  const common = [
    info("savings-scheme", "not-computed", "u.ae end of service page"),
    info("deductions", "needs-hr", "ER Art 29(1)"),
    info("other-dues", "needs-hr", "DL Art 53"),
  ];
  switch (route) {
    case "resignation":
      return [...(left === 0 ? [] : owedLines(allowance, c)), ...common];
    case "notice":
    case "probation":
      return [...(left === 0 ? [] : [{ id: "allowance-due",
        status: "computed" as const, direction: "to-employee" as const,
        amount: allowance, inTotal: true, basis: route === "probation"
          ? "DL Art 9(5)" : "DL Art 43(3)" }]),
      info("ilo-insurance", "not-computed", "ILOE scheme"), ...common];
    case "duty-breach":
      // Art 44 lists no notice and no allowance. Nothing in Art 44 or
      // Art 51 takes the gratuity away, and Art 39(1)(g) keeps it for a
      // dismissal that is a sanction: stated as unchanged (24cl).
      return [info("gratuity-effect", "note", "DL Art 39(1)(g), 44, 51"),
        info("ilo-insurance", "not-computed", "ILOE scheme"), ...common];
    case "closure":
    case "insolvency":
      // Neither Art 42(7)-(8) nor ER Art 25 says whether Art 43's
      // allowance applies: no figure unless HR adds the line by hand.
      return [info("allowance-closure", "needs-hr",
        "DL Art 42(7)-(8), 43(3)"),
      ...(c.hrDays === 0 ? [] : [{ id: "allowance-closure-hr",
        status: "computed" as const, direction: "to-employee" as const,
        amount: c.hrPay, inTotal: true,
        basis: "HR decision; DL Art 43(3) is silent here" }]),
      info("redundancy-pay", "not-computed", "not found in DL or ER"),
      info("ilo-insurance", "not-computed", "ILOE scheme"), ...common];
  }
}
