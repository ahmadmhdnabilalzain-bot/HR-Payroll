import {
  fils,
  NOTICE_MAX_DAYS,
  NOTICE_MIN_DAYS,
  PROBATION_NOTICE_DAYS,
  routeDues,
  type ExitRoute,
  type Fils,
  type RouteDue,
  type RouteResult,
} from "@payroll/engine";
import type { OtherDues } from "../pay/pay-state";
import {
  CHOICES_DEFAULT,
  liveDoc,
  type DocChoices,
  type ExitPolicy,
  type SettleDoc,
  type SettleLine,
} from "./state";
import type { DemoState } from "../demo/state";

/**
 * The settlement document's lines, worked out with no screen in it.
 * Gratuity and unused leave come from the settlement (they do not turn
 * on the route, DL Art 51); HR's other dues are added as they stand;
 * the route adds only what `routeDues` (engine) works out. A line the
 * sources do not support is "needs-hr" or "not-computed", never a
 * guess (docs/research/2026-11-29-uae-exit-and-termination.md).
 */
export interface SettlementFigures {
  gratuity: Fils;
  leavePay: Fils;
}

export interface DocInputs {
  route: ExitRoute;
  /** The notice period the contract holds (DL Art 43(1)). */
  noticeDays: number;
  /**
   * Days served, DERIVED from the records (`served.ts`); never typed.
   * Null when no notice dates are on record: then no allowance is
   * worked out and the document says so ("allowance-no-notice").
   */
  noticeServedDays: number | null;
  /**
   * The last wage received: the basic wage plus the cash allowances (DL
   * Art 1 "Wage"), the wage Art 43(2) to (4) use for the notice
   * allowance. It is not the basic wage that the gratuity uses. Null if
   * the contract salary is not on file.
   */
  wage: Fils | null;
  settlement: SettlementFigures;
  dues: OtherDues | undefined;
  choices?: DocChoices;
  /** DIFC employer: lines replacing the gratuity (settle-difc). */
  difc?: SettleLine[];
}

export interface Built {
  lines: SettleLine[];
  /** The settlement total (gratuity, leave, other dues) plus the
   * route's computed lines, less the lines taken from the person. */
  total: Fils;
  route: RouteResult | null;
  /** True when a line used the daily divisor, which the law does not
   * give: the page then states the assumption (owner 24ck). */
  assumed: boolean;
}

/** The notice HR may choose: Art 43(1), 30 to 90 days. */
export const NOTICE_MIN = NOTICE_MIN_DAYS;
export const NOTICE_MAX = NOTICE_MAX_DAYS;

/** The cancellation step in the leaver's checklist. */
export const CANCEL_ITEM = "visa-cancel";

/** Lines whose label carries HR's own words after a colon. */
const WITH_TEXT: readonly string[] = ["dues", "allowance-closure-hr",
  "allowance-deduction-off"];
export const carriesText = (id: string): boolean => WITH_TEXT.includes(id);

const money = (id: string, kind: SettleLine["kind"], amount: Fils,
  text = ""): SettleLine => ({ id, kind, amount, status: "computed",
  direction: "to-employee", inTotal: true, text, basis: "" });

const fromDue = (d: RouteDue, text = ""): SettleLine => ({ id: d.id,
  kind: "route", amount: d.amount, status: d.status,
  direction: d.direction, inTotal: d.inTotal, text, basis: d.basis });

/** Lines that are worked out from the daily divisor. */
const USES_DIVISOR: readonly string[] = ["allowance-due",
  "allowance-owed", "allowance-closure-hr"];

/** The signed amount of a line in the total: lines taken from the
 * person subtract. */
const signed = (l: SettleLine): bigint => l.direction === "from-employee"
  ? -(l.amount ?? 0n) : l.amount ?? 0n;

/**
 * The amount a line shows. A line taken from the person, and counted
 * in the total, reads as a minus so the column adds up; a debt shown
 * for information reads as the plain figure beside its label.
 */
export const shown = (l: SettleLine): Fils | null =>
  l.amount === null ? null : l.direction === "from-employee" && l.inTotal
    ? fils(-l.amount) : l.amount;

/** What the engine measures the days served against. */
const owed = (i: Pick<DocInputs, "route" | "noticeDays">): number =>
  i.route === "probation" ? PROBATION_NOTICE_DAYS : i.noticeDays;

export function buildDoc(i: DocInputs): Built {
  const c = i.choices ?? CHOICES_DEFAULT;
  const difc = i.difc ?? [];
  const lines: SettleLine[] = [
    ...(difc.some((l) => l.id === "difc-gratuity") ? difc : [
      { ...money("gratuity", "gratuity", i.settlement.gratuity),
        basis: "DL Art 51" }, ...difc]),
    { ...money("leave", "leave", i.settlement.leavePay),
      basis: "DL Art 29(9), ER Art 19(2)" },
  ];
  if (i.dues !== undefined) {
    lines.push(money("dues", "dues", i.dues.amount, i.dues.reason));
  }
  const noticeWage = i.route === "resignation" || i.route === "notice" ||
    i.route === "probation";
  if (noticeWage) {
    lines.push({ id: "notice-wage", kind: "note", amount: null,
      status: "note", direction: "none", inTotal: false, text: "",
      basis: "DL Art 43(2)" });
  }
  // What an owed allowance may be taken from: the settlement as it
  // stands before the route's lines (the engine caps the deduction).
  const before = fils(lines.reduce((n, l) => n + signed(l), 0n));
  const deductOn = c.clientDeduct && !c.deductRemoved;
  const result = i.wage === null ? null : routeDues({ route: i.route,
    lastWageMonthly: i.wage, noticeDays: i.noticeDays,
    noticeServedDays: i.noticeServedDays ?? owed(i),
    dailyDivisor: c.dailyDivisor,
    deductOwed: deductOn, deductFrom: before,
    ...(c.hrNoticeDays > 0 ? { hrNoticeDays: c.hrNoticeDays } : {}) })
    .value;
  if (result === null) {
    // The contract salary is not on file: the allowance is not worked
    // out, and the page says so instead of using a number.
    lines.push({ id: "allowance-unknown", kind: "route", amount: null,
      status: "needs-hr", direction: "none", inTotal: false, text: "",
      basis: "DL Art 43(3)" });
  } else {
    if (i.noticeServedDays === null && (i.route === "resignation" ||
      i.route === "notice" || i.route === "probation")) {
      // No notice start or last working date is on record: the days
      // served cannot be derived, so no allowance is worked out.
      lines.push({ id: "allowance-no-notice", kind: "route", amount: null,
        status: "needs-hr", direction: "none", inTotal: false, text: "",
        basis: "DL Art 43(3)" });
    }
    for (const d of result.dues) {
      if (d.id === "other-dues" && i.dues !== undefined) continue;
      lines.push(fromDue(d, d.id === "allowance-closure-hr"
        ? c.hrNoticeReason.trim() : ""));
      // The deduction is off for the company or for this case: say so,
      // with HR's reason where HR removed it.
      if (d.id === "allowance-owed" && !deductOn) {
        lines.push({ id: "allowance-deduction-off", kind: "route",
          amount: null, status: "note", direction: "none", inTotal: false,
          text: c.deductRemoved ? c.deductReason.trim() : "",
          basis: "DL Art 51(7), ER Art 29(1)" });
      }
    }
  }
  const total = fils(lines.filter((l) => l.inTotal && l.amount !== null)
    .reduce((n, l) => n + signed(l), 0n));
  return { lines, total, route: result,
    assumed: lines.some((l) => USES_DIVISOR.includes(l.id)) };
}

/** The document has gone out of date: the figures it was issued with
 * no longer match what the settlement says now. */
export function isStale(doc: SettleDoc, now: Built): boolean {
  return doc.total !== now.total || doc.lines.length !== now.lines.length ||
    doc.lines.some((l, n) => l.amount !== now.lines[n]?.amount);
}

export type DocState = "none" | "waiting" | "refused" | "signed";

export function stateOf(doc: SettleDoc | null): DocState {
  if (doc === null) return "none";
  if (doc.sign !== null) return "signed";
  return doc.refusal !== null ? "refused" : "waiting";
}

/** May the cancellation step be done? Only once the person has signed
 * the settlement document (owner ruling 24cc). */
export const cancellationOpen = (s: Pick<DemoState, "settleDocs">,
  employeeId: string): boolean =>
  stateOf(liveDoc(s, employeeId)) === "signed";

/** Why a leaver's checklist item is locked, or null. */
export function lockedBy(itemKey: string, s: Pick<DemoState,
  "settleDocs">, employeeId: string): DocState | null {
  if (itemKey !== CANCEL_ITEM) return null;
  const st = stateOf(liveDoc(s, employeeId));
  return st === "signed" ? null : st;
}

/* ----------------------- the notice and HR's choices ---------------- */

/**
 * The notice period a person's contract holds: their own override if
 * HR has set one, else the company's default (40 days, owner 24ck).
 */
export const noticeFor = (s: Pick<DemoState, "exitPolicy" |
  "noticeOverrides">, employeeId: string): number =>
  s.noticeOverrides[employeeId] ?? s.exitPolicy.noticeDays;

/**
 * What HR picks on the issue form. A `period` of null means
 * "the default": the notice the contract holds. The days served are
 * NOT a choice: they are derived from the records (`served.ts`, owner
 * ruling 24cm), so there is no field for them here.
 */
export interface RouteChoice {
  route: ExitRoute;
  period: string | null;
  deductRemoved: boolean;
  deductReason: string;
  hrNoticeDays: string;
  hrNoticeReason: string;
}

export const CHOICE_INITIAL: RouteChoice = { route: "resignation",
  period: null, deductRemoved: false, deductReason: "",
  hrNoticeDays: "", hrNoticeReason: "" };

/** Whole days, or NaN. */
export const days = (v: string): number =>
  /^\d{1,3}$/.test(v.trim()) ? Number(v) : Number.NaN;

/** The figures a choice stands for, with the defaults filled in. */
export interface Resolved {
  route: ExitRoute;
  /** NaN while the field holds something that is not whole days. */
  period: number;
  hrNoticeDays: number;
  choices: DocChoices;
}

/** The days the notice period owes: 14 in probation (Art 9), else the
 * contract's; what the days served are measured against. */
export const owedDays = (r: Pick<Resolved, "route" | "period">): number =>
  r.route === "probation" ? PROBATION_NOTICE_DAYS : r.period;

export function resolveChoice(c: RouteChoice, policy: ExitPolicy,
  contractNotice: number): Resolved {
  const period = c.period === null ? contractNotice : days(c.period);
  const hr = c.hrNoticeDays.trim() === "" ? 0 : days(c.hrNoticeDays);
  return { route: c.route, period, hrNoticeDays: hr,
    choices: { dailyDivisor: policy.dailyDivisor,
      clientDeduct: policy.deductOwed, deductRemoved: c.deductRemoved,
      deductReason: c.deductReason.trim(),
      hrNoticeDays: Number.isNaN(hr) ? 0 : hr,
      hrNoticeReason: c.hrNoticeReason.trim() } };
}

/**
 * Are the figures usable for this route? The period is Art 43(1)'s 30
 * to 90 days (Art 9: 14 in probation); a removed deduction and an added
 * notice line each need a reason (the reason is kept on the document,
 * and audited by the step that issues it).
 */
export function choiceOk(r: Resolved, c: RouteChoice): boolean {
  if (Number.isNaN(r.period) || Number.isNaN(r.hrNoticeDays)) return false;
  const probation = r.route === "probation";
  const limit = probation ? PROBATION_NOTICE_DAYS : r.period;
  if (!probation && (r.period < NOTICE_MIN || r.period > NOTICE_MAX)) {
    return false;
  }
  if (c.deductRemoved && c.deductReason.trim() === "") return false;
  if (r.hrNoticeDays > 0 && (c.hrNoticeReason.trim() === "" ||
    r.hrNoticeDays > limit)) return false;
  return true;
}

/** True when the route is one HR may add a notice line to by hand. */
export const mayAddNotice = (route: ExitRoute): boolean =>
  route === "closure" || route === "insolvency";
