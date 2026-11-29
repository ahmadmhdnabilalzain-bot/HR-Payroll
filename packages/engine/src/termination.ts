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

export type DueStatus = "computed" | "needs-hr" | "not-computed";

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
  /** The last wage received (basic plus cash allowances), a month. */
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

const DEFAULT_DIVISOR = 30;

/** The notice period of probation (DL Art 9(1)): 14 days in writing. */
export const PROBATION_NOTICE_DAYS = 14;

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
  const dues = linesFor(input.route, left, allowance);
  const total = fils(dues.filter((d) => d.inTotal && d.amount !== null)
    .reduce((n, d) => n + (d.amount ?? 0n), 0n));
  t.add({ id: "route.total", label: "Route lines in the total",
    formula: "sum of computed lines paid to the employee",
    inputs: { lines: dues.filter((d) => d.inTotal).map((d) => d.id)
      .join(",") }, result: String(total), rules: [] });
  return { value: { route: input.route, dues, total,
    assumptions: left > 0 && assumed ? ["dailyDivisor"] : [],
    steps: STEPS[input.route] }, trace: t.lines() };
}

const info = (id: string, status: DueStatus, basis: string): RouteDue =>
  ({ id, status, direction: "none", amount: null, inTotal: false, basis });

function linesFor(route: ExitRoute, left: number, allowance: Fils)
  : RouteDue[] {
  const common = [
    info("savings-scheme", "not-computed", "u.ae end of service page"),
    info("deductions", "needs-hr", "ER Art 29(1)"),
    info("other-dues", "needs-hr", "DL Art 53"),
  ];
  switch (route) {
    case "resignation":
      // The employee who leaves short owes the allowance, but ER Art 29
      // does not list it among the deductions: shown, not deducted.
      return [...(left === 0 ? [] : [{ id: "allowance-owed",
        status: "computed" as const, direction: "from-employee" as const,
        amount: allowance, inTotal: false, basis: "DL Art 43(3)" },
      info("allowance-deduction", "needs-hr", "ER Art 29(1)")]),
      ...common];
    case "notice":
    case "probation":
      return [...(left === 0 ? [] : [{ id: "allowance-due",
        status: "computed" as const, direction: "to-employee" as const,
        amount: allowance, inTotal: true, basis: route === "probation"
          ? "DL Art 9(5)" : "DL Art 43(3)" }]),
      info("ilo-insurance", "not-computed", "ILOE scheme"), ...common];
    case "duty-breach":
      // Art 44 lists no notice and no allowance; whether the gratuity
      // survives is not stated in the text: HR decides.
      return [info("gratuity-effect", "needs-hr", "DL Art 39(1)(g), 44, 51"),
        info("ilo-insurance", "not-computed", "ILOE scheme"), ...common];
    case "closure":
    case "insolvency":
      // Neither Art 42(7)-(8) nor ER Art 25 says whether Art 43's
      // allowance applies: shown for information, not in the total.
      return [{ id: "allowance-closure", status: "needs-hr",
        direction: "none", amount: allowance, inTotal: false,
        basis: "DL Art 42(7)-(8), 43(3)" },
      info("redundancy-pay", "not-computed", "not found in DL or ER"),
      info("ilo-insurance", "not-computed", "ILOE scheme"), ...common];
  }
}
