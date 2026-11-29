import {
  classifyDay,
  dayPolicyOf,
  standardMinutesOn,
  type DayClass,
} from "../absence/classify";
import { unexplainedToday } from "../absence/detect";
import { datesOf, isWorkingDay } from "../absence/rules";
import { dayView } from "../clock/model";
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { shortKey } from "./state";

/**
 * The red flags HR sees beside a person's name (24bk): no payment
 * account, an invalid one, an absence nobody justified, and days below
 * the standard hours. ONE selector builds them; the People list, the
 * profile, the Attendance page, Home, the bell and the pay checks all
 * read it, so a count and its list cannot disagree. Pure; reads only
 * the data and the store. A flag never carries an amount.
 */
export type FlagKind = "no-account" | "invalid-account" | "unjustified" |
  "below-standard";

export interface ShortDay {
  date: string;
  worked: number;
  standard: number;
  cls: DayClass;
  /** HR has answered "not justified": still flagged, no longer asked. */
  decided: boolean;
}

export interface PersonFlag {
  kind: FlagKind;
  employeeId: string;
  /** Dates behind an absence or a shortfall flag, oldest first. */
  dates: string[];
  /** Below-standard days with their minutes. */
  short: ShortDay[];
}

export interface PersonFlags {
  employeeId: string;
  name: string;
  flags: PersonFlag[];
}

/** Who reads the flags: HR (the General manager reads the pay checks
 * and the signing page, which show the account flag on their own). */
export const mayReadFlags = (role: Role): boolean => role === "hr";

const covers = (r: { startDate: string; endDate: string }, date: string):
  boolean => r.startDate <= date && date <= r.endDate;

/** Days of one person below the standard, from the clock and the
 * seeded Time data, as of the demo's today. */
export function shortDaysOf(d: DemoData, s: DemoState): Map<string,
  ShortDay[]> {
  const out = new Map<string, ShortDay[]>();
  const p = dayPolicyOf(s);
  const seen = new Set<string>();
  const push = (id: string, date: string, worked: number): void => {
    const k = shortKey(id, date);
    if (seen.has(k)) return;
    seen.add(k);
    const person = d.people.person(id);
    if (person === null || person.status === "left" ||
      person.joinedOn > date || !isWorkingDay(date)) return;
    const shift = d.clock.shift(id, date);
    if (shift !== null && !shift.working) return;
    if (s.absences.some((r) => !r.voided && r.employeeId === id &&
      covers(r, date))) return;
    if (requestRows(d, s).some((r) => r.employeeId === id &&
      (r.state === "booked" || r.state === "waiting") &&
      covers(r, date))) return;
    const standard = standardMinutesOn(d, s, date);
    const cls = classifyDay(worked, standard, p);
    // A recorded half day and a full day are not shortfalls.
    if (cls === "full" || cls === "half") return;
    const note = s.shortNotes[k];
    if (note?.decision?.status === "justified") return;
    const row: ShortDay = { date, worked, standard, cls,
      decided: note?.decision?.status === "not-justified" };
    out.set(id, [...(out.get(id) ?? []), row]);
  };
  // The clock's own day replaces the seeded one for that person.
  const live = new Set<string>();
  for (const e of s.clockEvents) {
    if (!e.undone) live.add(shortKey(e.employeeId, e.date));
  }
  for (const k of live) {
    const [id = "", date = ""] = k.split("|");
    const v = dayView(d, s, id, date);
    // A day still under way is not a shortfall yet.
    if (v.phase === "done") push(id, date, v.worked);
  }
  const t = peekTime();
  if (t !== null) {
    for (const x of t.days) {
      if (x.state === "present" &&
        !live.has(shortKey(x.employeeId, x.date))) {
        push(x.employeeId, x.date, x.workedMinutes);
      }
    }
  }
  for (const rows of out.values()) rows.sort((a, b) =>
    a.date.localeCompare(b.date));
  return out;
}

/** Absent days nobody justified: open no-shows and unauthorised
 * records. Recording a justification (or leave) clears them. */
export function unjustifiedOf(d: DemoData, s: DemoState): Map<string,
  string[]> {
  const out = new Map<string, string[]>();
  const add = (id: string, dates: string[]): void => {
    out.set(id, [...new Set([...(out.get(id) ?? []), ...dates])].sort());
  };
  for (const u of unexplainedToday(d, s)) add(u.employeeId, [u.date]);
  for (const r of s.absences) {
    if (r.voided || r.kind !== "unauthorised") continue;
    add(r.employeeId, datesOf(r.startDate, r.endDate).filter(isWorkingDay));
  }
  return out;
}

/** Everyone with a flag, in name order; empty for a role that may not
 * read them. */
export function personFlags(d: DemoData, s: DemoState): PersonFlags[] {
  // The General manager signs the run, so reads the account flags too.
  const hr = mayReadFlags(s.role);
  if (!hr && s.role !== "gm") return [];
  const by = new Map<string, PersonFlag[]>();
  const add = (f: PersonFlag): void => {
    by.set(f.employeeId, [...(by.get(f.employeeId) ?? []), f]);
  };
  const noAccount = new Set(d.heldIds());
  for (const id of noAccount) add({ kind: "no-account", employeeId: id,
    dates: [], short: [] });
  for (const id of d.badIbanIds()) {
    if (!noAccount.has(id)) add({ kind: "invalid-account", employeeId: id,
      dates: [], short: [] });
  }
  if (hr) {
    for (const [id, dates] of unjustifiedOf(d, s)) add({
      kind: "unjustified", employeeId: id, dates, short: [] });
    for (const [id, short] of shortDaysOf(d, s)) add({ kind:
      "below-standard", employeeId: id, dates: short.map((x) => x.date),
    short });
  }
  return [...by.entries()].map(([employeeId, flags]) => ({ employeeId,
    name: d.people.person(employeeId)?.name.en ?? employeeId, flags }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** One person's flags (empty when none). */
export const flagsOf = (all: readonly PersonFlags[], id: string):
  PersonFlag[] => all.find((x) => x.employeeId === id)?.flags ?? [];

/** People per kind: the number a count shows equals the list's length. */
export function flagCounts(all: readonly PersonFlags[]):
  Record<FlagKind, number> {
  const n: Record<FlagKind, number> = { "no-account": 0,
    "invalid-account": 0, unjustified: 0, "below-standard": 0 };
  for (const p of all) {
    for (const f of p.flags) n[f.kind] += 1;
  }
  return n;
}

/** Shortfall days still waiting for HR's answer, for the To-do. */
export function undecidedShort(d: DemoData, s: DemoState):
  { employeeId: string; date: string; reasoned: boolean }[] {
  if (!mayReadFlags(s.role)) return [];
  const out: { employeeId: string; date: string; reasoned: boolean }[] = [];
  for (const [id, rows] of shortDaysOf(d, s)) {
    for (const r of rows) {
      if (r.decided) continue;
      out.push({ employeeId: id, date: r.date,
        reasoned: s.shortNotes[shortKey(id, r.date)] !== undefined });
    }
  }
  return out.sort((a, b) => a.employeeId.localeCompare(b.employeeId) ||
    a.date.localeCompare(b.date));
}
