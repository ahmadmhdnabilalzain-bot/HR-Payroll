import {
  leaveBalance,
  leaveRule,
  toDayNumber,
  type LeaveBalance,
  type LeaveKind,
  type LeaveRuleInfo,
} from "@payroll/engine";
import type { LeaveTypeId } from "../demo/data/people-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { calendarDays } from "../timeoff/draft";
import { policyOf, type AbsenceKind, type AbsenceRecord }
  from "./state";

/**
 * The rules side of absence (24bb): which leave type is which engine
 * rule, what proof it asks for, how many days a span takes, and the
 * balance per person per leave year with the pay band of the next day.
 * Every number comes from `@payroll/engine` (packages/engine/src/leave);
 * nothing is worked out here but counting days. Engineering reading of
 * the law, not legal advice: verify with a lawyer.
 */
export const YEAR = "2026";

const KIND_OF: Record<LeaveTypeId, LeaveKind> = {
  "lt-annual": "annual", "lt-sick": "sick", "lt-maternity": "maternity",
  "lt-parental": "parental", "lt-bereavement": "bereavement",
  "lt-study": "study", "lt-unpaid": "unpaid",
};

export const kindOfType = (id: LeaveTypeId): LeaveKind => KIND_OF[id];

/** The kinds a balance is shown for, in the order shown. */
export const BALANCE_KINDS: readonly LeaveKind[] = ["annual", "sick",
  "maternity", "parental", "bereavement", "study", "unpaid", "hajj"];

/** The words for each kind (screens read the catalogue for Arabic). */
export const KIND_WORD: Record<AbsenceKind | "hajj", string> = {
  sick: "Sick leave", maternity: "Maternity leave",
  parental: "Parental leave", bereavement: "Bereavement leave",
  study: "Study leave", annual: "Annual leave", unpaid: "Unpaid leave",
  unauthorised: "Unauthorised absence", hajj: "Hajj leave" };

/** The medical or other paper each kind asks for. */
export const PROOF_DOC: Record<AbsenceKind, string> = {
  sick: "Medical certificate", maternity: "Maternity proof",
  parental: "Leave proof", bereavement: "Leave proof",
  study: "Leave proof", annual: "Leave proof", unpaid: "Leave proof",
  unauthorised: "Leave proof" };

/** Paper types that only HR and the person read (never IT or a
 * manager): the Document library hides them from other roles. */
export const PRIVATE_DOC_TYPES: ReadonlySet<string> = new Set(
  Object.values(PROOF_DOC));

/** Is proof asked for this kind, by the rule in force? */
export function proofNeeded(kind: AbsenceKind, onDate: string,
  s: Pick<DemoState, "absencePolicy">): boolean {
  if (kind === "unauthorised") return false;
  return leaveRule(kind, onDate, policyOf(s)).proofRequired;
}

/** Proof state of a record, in the words a manager may read. */
export type ProofState = "none-needed" | "awaited" | "received";

export const proofStateOf = (r: AbsenceRecord): ProofState =>
  r.proof !== null ? "received" : r.proofNeeded ? "awaited"
    : "none-needed";

const DOW = (iso: string): number => (((toDayNumber(iso) + 4) % 7) + 7) % 7;
/** UAE private-sector weekend of the demo: Saturday and Sunday. */
export const isWorkingDay = (iso: string): boolean =>
  DOW(iso) !== 0 && DOW(iso) !== 6;

/** Every date from `start` to `end`, inclusive. */
export function datesOf(start: string, end: string): string[] {
  const out: string[] = [];
  for (let n = toDayNumber(start); n <= toDayNumber(end); n += 1) {
    out.push(new Date(n * 86400000).toISOString().slice(0, 10));
  }
  return out;
}

/** The dates of a record that the payroll counts: working days. */
export const payDates = (start: string, end: string): string[] =>
  datesOf(start, end).filter(isWorkingDay);

/** Days a span takes on a kind's own basis (calendar or working). */
export function spanDays(kind: AbsenceKind, start: string, end: string,
  s: Pick<DemoState, "absencePolicy">): number {
  if (end < start) return 0;
  if (kind === "unauthorised") return payDates(start, end).length;
  const basis = leaveRule(kind, start, policyOf(s)).dayBasis;
  return basis === "calendar" ? calendarDays(start, end)
    : payDates(start, end).length;
}

/** Days used of a kind in the leave year: booked requests and records. */
export function usedDays(d: DemoData, s: DemoState, id: string,
  kind: AbsenceKind, before?: string): number {
  const rows = requestRows(d, s).filter((r) => r.employeeId === id &&
    r.state === "booked" && KIND_OF[r.leaveTypeId] === kind &&
    r.startDate.startsWith(YEAR) && (before === undefined ||
      r.startDate < before));
  const fromRequests = rows.reduce((n, r) => n + spanDays(kind,
    r.startDate, r.endDate, s), 0);
  const fromRecords = s.absences.filter((r) => !r.voided &&
    r.employeeId === id && r.kind === kind &&
    r.startDate.startsWith(YEAR) &&
    (before === undefined || r.startDate < before))
    .reduce((n, r) => n + r.days, 0);
  return fromRequests + fromRecords;
}

export interface BalanceRow {
  kind: LeaveKind;
  balance: LeaveBalance;
  rule: LeaveRuleInfo;
}

/** One person's balances for the leave year, with the next day's band. */
export function balancesOf(d: DemoData, s: DemoState, id: string):
  BalanceRow[] {
  const p = d.people.person(id);
  if (p === null) return [];
  const on = d.people.asOf;
  const policy = policyOf(s);
  return BALANCE_KINDS.filter((k) => k !== "maternity" ||
    p.gender === "female").map((kind) => {
    const used = kind === "hajj" ? 0 : usedDays(d, s, id,
      kind as AbsenceKind);
    const balance = leaveBalance({ kind, usedDays: used, nextDate: on,
      probationEndDate: p.probationEndsOn, policy });
    return { kind, balance, rule: balance.rule };
  });
}
