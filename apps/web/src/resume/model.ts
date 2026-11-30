import { addDays, daysBetween } from "@payroll/engine";
import { isWorkingDay } from "../absence/rules";
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { minDaysOf, type ResumeMark } from "./state";

/**
 * Who is away on long leave and when they are expected back (gap 15).
 * Pure; reads the leave requests (`demo/time-off`, booked only), the
 * absence records (`absence`, not voided) and the attendance records.
 *
 * - Long leave: a booked leave or an absence record of at least the
 *   company's number of calendar days (`leave.resumptionAfterDays`).
 * - Expected back: the first working day after the last day of leave.
 * - Status: HR recorded the return ("back"); before the expected day
 *   ("away"); attendance logged on or after it but not yet recorded by
 *   HR ("seen"); otherwise a red flag ("not-back").
 */
export type ResumeStatus = "away" | "seen" | "back" | "not-back";

export interface LongLeave {
  key: string;
  employeeId: string;
  source: "leave" | "absence";
  /** A leave type id (`lt-annual`) or an absence kind. */
  kind: string;
  startDate: string;
  endDate: string;
  days: number;
  expectedOn: string;
  status: ResumeStatus;
  /** First attendance on or after the expected day, if any. */
  seenOn: string | null;
  mark: ResumeMark | null;
}

/** The first working day after `end`. */
export function expectedBack(end: string): string {
  let d = addDays(end, 1);
  for (let i = 0; i < 14 && !isWorkingDay(d); i += 1) d = addDays(d, 1);
  return d;
}

/** First attendance on or after `from`, from the app's log or the
 * device records. */
export function firstSeen(s: DemoState, id: string, from: string)
  : string | null {
  const dates = [
    ...s.clockEvents.filter((e) => !e.undone && e.employeeId === id &&
      e.kind === "in").map((e) => e.date),
    ...(peekTime()?.days ?? []).filter((x) => x.employeeId === id &&
      x.state === "present").map((x) => x.date),
  ].filter((x) => x >= from).sort();
  return dates[0] ?? null;
}

export function statusOf(today: string, expectedOn: string,
  seenOn: string | null, mark: ResumeMark | null): ResumeStatus {
  if (mark !== null) return "back";
  if (today < expectedOn) return "away";
  return seenOn !== null ? "seen" : "not-back";
}

const ORDER: Record<ResumeStatus, number> = { "not-back": 0, seen: 1,
  away: 2, back: 3 };

export function longLeaves(d: DemoData, s: DemoState): LongLeave[] {
  const today = d.people.asOf;
  const min = minDaysOf(s);
  const out: LongLeave[] = [];
  const push = (x: Omit<LongLeave, "days" | "expectedOn" | "status" |
    "seenOn" | "mark">): void => {
    const p = d.people.person(x.employeeId);
    if (p === null || p.status === "left") return;
    const days = daysBetween(x.startDate, x.endDate) + 1;
    if (days < min) return;
    const expectedOn = expectedBack(x.endDate);
    const seenOn = firstSeen(s, x.employeeId, expectedOn);
    const mark = s.resumes[x.key] ?? null;
    out.push({ ...x, days, expectedOn, seenOn, mark,
      status: statusOf(today, expectedOn, seenOn, mark) });
  };
  for (const r of requestRows(d, s)) {
    if (r.state !== "booked") continue;
    push({ key: `leave:${r.id}`, employeeId: r.employeeId,
      source: "leave", kind: r.leaveTypeId, startDate: r.startDate,
      endDate: r.endDate });
  }
  for (const a of s.absences) {
    if (a.voided) continue;
    push({ key: `absence:${a.id}`, employeeId: a.employeeId,
      source: "absence", kind: a.kind, startDate: a.startDate,
      endDate: a.endDate });
  }
  return out.sort((a, b) => ORDER[a.status] - ORDER[b.status] ||
    a.expectedOn.localeCompare(b.expectedOn) ||
    a.key.localeCompare(b.key));
}

/** The people flagged "not back", for the page's count. */
export const notBack = (xs: readonly LongLeave[]): LongLeave[] =>
  xs.filter((x) => x.status === "not-back");
