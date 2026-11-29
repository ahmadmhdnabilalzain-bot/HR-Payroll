import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { dateOf, type DisplayDate } from "./display";
import { shiftOn, shifts } from "./time";
import type { DemoCompany, DemoEmployee, DayStatus } from "./types";

/**
 * Figures the HR Home priority board reads that no other selector
 * gives yet: who is in today (from the attendance record), today's
 * shifts, labour cards, and people moments (birthdays, work
 * anniversaries, new joiners). Pure and deterministic; FICTIONAL.
 */

/** Minutes after 08:00 that still count as on time (the Time rule). */
export const BOARD_LATE_AFTER = 8 * 60 + 15;

export interface PersonToday {
  employeeId: string;
  name: string;
  status: DayStatus | "late" | "no-record";
  /** "08:02", or null when nothing was clocked. */
  clockIn: string | null;
}

export interface AttendanceToday {
  date: DisplayDate;
  /** Employed today (the leaver is not counted). */
  total: number;
  present: number;
  late: number;
  leave: number;
  absent: number;
  noRecord: number;
  /** Everyone not at work today, then the late, in that order. */
  out: PersonToday[];
  lateList: PersonToday[];
}

const employedOn = (e: DemoEmployee, iso: string): boolean =>
  e.joiningDate <= iso && (e.leavingDate === null || iso <= e.leavingDate);

const minutesOf = (stamp: string): number =>
  Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16));

/** Who is in, late, on leave or away on a day, from the record. */
export function attendanceOn(c: DemoCompany, iso: string = AS_OF)
  : AttendanceToday {
  const rows = c.employees.filter((e) => employedOn(e, iso)).map((e)
    : PersonToday => {
    const day = c.attendance.find((a) => a.employeeId === e.id &&
      a.date === iso);
    const clock = day?.clockIn ?? null;
    const status: PersonToday["status"] = day === undefined ? "no-record"
      : day.status === "present" && clock !== null &&
        minutesOf(clock) > BOARD_LATE_AFTER ? "late" : day.status;
    return { employeeId: e.id, name: e.fullName, status,
      clockIn: clock === null ? null : clock.slice(11, 16) };
  });
  const n = (s: PersonToday["status"]) =>
    rows.filter((r) => r.status === s).length;
  return { date: dateOf(iso), total: rows.length,
    present: n("present") + n("late"), late: n("late"), leave: n("leave"),
    absent: n("absent-unpaid"), noRecord: n("no-record"),
    out: rows.filter((r) => r.status === "leave" ||
      r.status === "absent-unpaid" || r.status === "no-record"),
    lateList: rows.filter((r) => r.status === "late") };
}

export interface ShiftToday { shiftId: string; label: string;
  hours: string; people: number }

/** Today's shifts: head office or branch day by where people sit. */
export function shiftsOn(c: DemoCompany, iso: string = AS_OF)
  : ShiftToday[] {
  const staff = c.employees.filter((e) => employedOn(e, iso));
  // Each person is on exactly one shift; shifts nobody works stay out.
  return shifts().map((s) => ({
    shiftId: s.id, label: s.label, hours: s.display.hours,
    people: staff.filter((e) => shiftOn(e, iso).id === s.id).length }))
    .filter((s) => s.people > 0);
}

export interface LabourCard { id: string; employeeId: string;
  name: string; expiresOn: DisplayDate; daysLeft: number }

/**
 * Labour cards (work permits) of the fictional bank: a seam until the
 * documents data carries them. [employee, days from the demo date].
 */
const LABOUR_CARDS: readonly [string, number][] = [
  ["emp-017", 12], ["emp-011", 48], ["emp-025", 140], ["emp-020", 210],
];

export function labourCards(c: DemoCompany): LabourCard[] {
  return LABOUR_CARDS.map(([id, offset], i) => {
    const e = c.employees.find((x) => x.id === id)!;
    const on = addDays(AS_OF, offset);
    return { id: `lc-${String(i + 1).padStart(3, "0")}`, employeeId: id,
      name: e.fullName, expiresOn: dateOf(on),
      daysLeft: daysBetween(AS_OF, on) };
  }).sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Birthdays on file (month-day only; the year stays private). */
const BIRTHDAYS: readonly [string, string][] = [
  ["emp-012", "10-29"], ["emp-021", "11-01"], ["emp-006", "11-12"],
  ["emp-027", "12-03"],
];

export type MomentKind = "birthday" | "anniversary" | "joined" |
  "probation-end";

export interface PeopleMoment { kind: MomentKind; employeeId: string;
  name: string; on: DisplayDate; daysAway: number;
  /** Whole years for an anniversary, else null. */
  years: number | null }

const yearOf = (iso: string): number => Number(iso.slice(0, 4));

/** The next date on or after `from` with this month-day. */
function nextOn(monthDay: string, from: string): string {
  const y = yearOf(from);
  const here = `${y}-${monthDay}`;
  return here >= from ? here : `${y + 1}-${monthDay}`;
}

/**
 * People moments in the `days` from the demo date: birthdays, work
 * anniversaries, joiners and probation ends; soonest first.
 */
export function peopleMoments(c: DemoCompany, days = 7,
  from: string = AS_OF): PeopleMoment[] {
  const end = addDays(from, days - 1);
  const staff = c.employees.filter((e) => employedOn(e, from) ||
    e.joiningDate > from);
  const mk = (kind: MomentKind, e: DemoEmployee, on: string,
    years: number | null = null): PeopleMoment => ({ kind,
    employeeId: e.id, name: e.fullName, on: dateOf(on),
    daysAway: daysBetween(from, on), years });
  const out: PeopleMoment[] = [];
  for (const [id, md] of BIRTHDAYS) {
    const e = staff.find((x) => x.id === id);
    if (e !== undefined) out.push(mk("birthday", e, nextOn(md, from)));
  }
  for (const e of staff) {
    if (e.joiningDate >= from && e.joiningDate <= end) {
      out.push(mk("joined", e, e.joiningDate));
    } else if (e.joiningDate < from) {
      const on = nextOn(e.joiningDate.slice(5), from);
      out.push(mk("anniversary", e, on, yearOf(on) -
        yearOf(e.joiningDate)));
    }
    if (e.probationEndDate !== null && e.probationEndDate >= from) {
      out.push(mk("probation-end", e, e.probationEndDate));
    }
  }
  return out.filter((m) => m.on.iso <= end).sort((a, b) =>
    a.daysAway - b.daysAway || a.name.localeCompare(b.name));
}

/** The first moment of a kind after the window, for "next:" lines. */
export function nextMoment(c: DemoCompany, kind: MomentKind, days = 7,
  from: string = AS_OF): PeopleMoment | null {
  return peopleMoments(c, 366, from).find((m) => m.kind === kind &&
    m.daysAway >= days) ?? null;
}
