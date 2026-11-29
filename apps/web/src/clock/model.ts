import {
  breakMinutes,
  flagsFor,
  mayReadLocation,
  mayTakePhoto,
  phaseOf,
  spansOf,
  trackingOn,
  workedMinutes,
  type ClockPhase,
  type Flags,
} from "@payroll/time-client/clock";
import type { DaySheet } from "@payroll/engine";
import { eventsOf, hhmmOf, minuteOf, type ClockEvent }
  from "../demo/clock-state";
import type { ClockOvertime, ClockShift } from "../demo/data/clock-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";

/**
 * Employee attendance logging, as pure selectors over the data and the store:
 * one person's day, the rules for a photo and a place, the overlay the
 * Time boards read, and the alerts. Who may see what is decided here:
 * a manager reads a summary (in, late, the site's name), never a
 * place or a distance; HR reads the exceptions; IT reads nothing.
 */

export const todayOf = (d: DemoData): string => d.payCalendar().asOf;

export interface DayView {
  employeeId: string;
  date: string;
  events: ClockEvent[];
  phase: ClockPhase;
  inMinute: number | null;
  outMinute: number | null;
  /** Minutes worked so far on the demo clock. */
  worked: number;
  breaks: number;
  shift: ClockShift | null;
  flags: Flags;
  sheet: DaySheet | null;
  overtime: ClockOvertime | null;
}

/** One person's day. `others` hides what is still waiting to send. */
export function dayView(d: DemoData, s: DemoState, employeeId: string,
  date: string, others = false): DayView {
  const all = eventsOf(s, employeeId, date)
    .filter((e) => !others || !e.queued);
  const timed = all.map((e) => ({ kind: e.kind, minute: e.minute }));
  const now = minuteOf(s.clockNow);
  const phase = phaseOf(all);
  const first = all.find((e) => e.kind === "in");
  const last = [...all].reverse().find((e) => e.kind === "out");
  const shift = d.clock.shift(employeeId, date);
  const inMinute = first?.minute ?? null;
  const outMinute = last?.minute ?? null;
  const sheet = first === undefined ? null : d.clock.daySheet(employeeId,
    date, spansOf(timed), phase === "working" || phase === "on-break");
  return { employeeId, date, events: all, phase, inMinute, outMinute,
    worked: workedMinutes(timed, now), breaks: breakMinutes(timed, now),
    shift, flags: flagsFor(shift?.working === true ? shift : null,
      d.clock.graceMinutes, inMinute, outMinute),
    sheet, overtime: phase === "done" && sheet !== null
      ? d.clock.overtime(sheet) : null };
}

/** The person this role stands for. */
export const meOf = (d: DemoData, s: Pick<DemoState, "role">): string =>
  personFor(d, s.role);

/** The rules for one capture at a clock event. */
export function captureRules(s: DemoState, employeeId: string,
  answered?: boolean) {
  const c = s.clockConsent[employeeId];
  const mode = s.clockSetting.mode;
  // `answered`: the notice was just answered and the store has not
  // caught up yet in this render.
  const seen = c !== undefined || answered !== undefined;
  const agreed = answered ?? c?.agreed === true;
  return {
    mode,
    seen,
    agreed,
    photo: (k: ClockEvent["kind"]) => mayTakePhoto({ mode,
      noticeSeen: seen, agreed }, k),
    place: (k: ClockEvent["kind"]) => mayReadLocation({
      policyAllows: mode === "photo+location", noticeSeen: seen,
      locationConsent: agreed }, k),
  };
}

/** The bar's session: tracking runs while a consenting person works. */
export function sessionOf(d: DemoData, s: DemoState, employeeId: string) {
  const v = dayView(d, s, employeeId, todayOf(d));
  return { consented: s.clockConsent[employeeId] !== undefined,
    phase: v.phase, paused: s.clockPaused[employeeId] === true };
}

export const trackingIsOn = (d: DemoData, s: DemoState, id: string):
  boolean => trackingOn(sessionOf(d, s, id));

/** Who may open a photo: HR always; the General manager or the line
 * manager only when the company's setting widens it. IT never. */
export function mayOpenPhoto(role: Role, access: string): boolean {
  return role === "hr" || (role === "gm" && access === "hr-gm") ||
    (role === "manager" && access === "hr-manager");
}

/* ------------------------------ Boards --------------------------- */

export type LivePresence = "present" | "late" | "absent" | "not-yet";

export interface LiveRow { id: string; presence: LivePresence;
  clockIn: string | null; lateMinutes: number; clockedOut: boolean }

/** Roles that read the live clock overlay. IT reads none of it. */
export const mayReadClock = (r: Role): boolean =>
  r === "hr" || r === "gm" || r === "manager";

/**
 * Today's row for a person the clock decides: someone with events
 * today, or someone who starts the day with no attendance logged. Null for
 * everyone else (the seeded record stands).
 */
export function liveRow(d: DemoData, s: DemoState, id: string)
  : LiveRow | null {
  if (!mayReadClock(s.role)) return null;
  const date = todayOf(d);
  const v = dayView(d, s, id, date, true);
  if (v.inMinute !== null) {
    return { id, presence: v.flags.lateMinutes > 0 ? "late" : "present",
      clockIn: hhmmOf(v.inMinute), lateMinutes: v.flags.lateMinutes,
      clockedOut: v.phase === "done" };
  }
  if (!d.clock.startsNotIn(id)) return null;
  const sh = v.shift;
  const over = sh !== null && minuteOf(s.clockNow) >
    sh.start + d.clock.graceMinutes;
  return { id, presence: over ? "absent" : "not-yet", clockIn: null,
    lateMinutes: 0, clockedOut: false };
}

/* ------------------------------ Alerts --------------------------- */

export type AlertKind = "late" | "missing" | "away" | "gap";

export interface ClockAlert {
  /** `<kind>:<employee>:<date>`, the item page's id. */
  id: string;
  kind: AlertKind;
  employeeId: string;
  date: string;
  detail: string;
}

const alertId = (k: AlertKind, e: string, date: string): string =>
  `${k}:${e}:${date}`;

/** Parse an alert id back; null when it is not one. */
export function parseAlert(id: string): { kind: AlertKind;
  employeeId: string; date: string } | null {
  const [kind, employeeId, date] = id.split(":");
  if (kind === undefined || employeeId === undefined ||
    date === undefined) return null;
  if (!["late", "missing", "away", "gap"].includes(kind)) return null;
  return { kind: kind as AlertKind, employeeId, date };
}

/** Who has an alert today. Late and missing are for the manager and
 * HR; away and gap (photo or place missing) are HR's exceptions. */
export function alertsToday(d: DemoData, s: DemoState,
  people: readonly string[]): ClockAlert[] {
  if (!mayReadClock(s.role)) return [];
  const date = todayOf(d);
  const out: ClockAlert[] = [];
  for (const id of people) {
    const row = liveRow(d, s, id);
    if (row?.presence === "late") out.push({ id: alertId("late", id, date),
      kind: "late", employeeId: id, date, detail: `In at ${row.clockIn ??
        ""}, ${row.lateMinutes} minutes after the shift start.` });
    if (row?.presence === "absent") out.push({ id: alertId("missing", id,
      date), kind: "missing", employeeId: id, date,
    detail: "No attendance logged yet, and no leave booked." });
    if (s.role !== "hr" && s.role !== "gm") continue;
    const evs = dayView(d, s, id, date, true).events;
    if (evs.some((e) => e.away)) out.push({ id: alertId("away", id, date),
      kind: "away", employeeId: id, date,
      detail: "Attendance logged away from a site, with a reason." });
    if (evs.some((e) => e.gaps.length > 0)) out.push({ id: alertId("gap",
      id, date), kind: "gap", employeeId: id, date,
    detail: "A wanted photo or place is missing, with a reason." });
  }
  return out;
}
