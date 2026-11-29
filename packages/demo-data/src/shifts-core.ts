/**
 * Shifts and branches: the vocabulary, the shift and pattern library,
 * and the roster a set of patterns, leave, holidays and hand edits
 * makes. Pure and fixed (no clock, no randomness). Hours are minutes
 * from midnight, Dubai time. Every legal figure is read from the
 * engine's `ae-time` pack; none is typed here. Spec:
 * docs/specs/2026-11-29-shifts-branches.md.
 */
import {
  addDays,
  daysBetween,
  loadTimeParams,
  selectPack,
  TIME_PACKS,
  type ShiftSlot,
  type TimeParams,
} from "@payroll/engine";
import { weekday } from "./calendar";

export type RoleKey = "manager" | "service" | "teller" | "payments" |
  "ops" | "ops-lead" | "office";

export type ShiftKind = "day" | "early" | "late" | "split" | "night" |
  "extra" | "saturday";

export interface ShiftDef {
  id: string;
  label: string;
  kind: ShiftKind;
  /** The clock intervals a person is at work (a split shift has two). */
  parts: { start: number; end: number }[];
  /** What the engine sees: the whole span, the gap as the break. */
  slot: ShiftSlot;
}

const mk = (id: string, label: string, kind: ShiftKind,
  parts: [number, number][], breakMinutes: number): ShiftDef => ({
  id, label, kind, parts: parts.map(([start, end]) => ({ start, end })),
  slot: { start: parts[0]![0], end: parts[parts.length - 1]![1],
    breakMinutes } });

/** Sample shift hours of the fictional bank (company-entered). */
export const SHIFTS: readonly ShiftDef[] = [
  mk("S-DAY", "Day", "day", [[480, 1020]], 60),
  mk("S-EARLY", "Early", "early", [[420, 960]], 60),
  mk("S-LATE", "Late", "late", [[660, 1200]], 60),
  mk("S-SPLIT", "Split", "split", [[480, 720], [960, 1200]], 240),
  mk("S-NIGHT", "Night", "night", [[1320, 1800]], 30),
  mk("S-DAY-X2", "Day plus 2 hours", "extra", [[480, 1140]], 60),
  mk("S-SAT", "Saturday counter", "saturday", [[480, 780]], 0),
];

export const shiftDef = (id: string): ShiftDef => {
  const s = SHIFTS.find((x) => x.id === id);
  if (s === undefined) throw new Error(`SHIFT_UNKNOWN ${id}`);
  return s;
};

/** The shift's hours on a day: the Ramadan variant when it applies. */
export interface Ramadan { from: string; to: string }
export const inRamadan = (date: string, r: Ramadan | null): boolean =>
  r !== null && date >= r.from && date <= r.to;

/** The `ae-time` rule values on a date (a pack is chosen by date). */
export const timeParamsOn = (date: string): TimeParams =>
  loadTimeParams(selectPack(TIME_PACKS, date), undefined);

/** Ramadan hours: the end comes in by the pack's reduction. */
export function shiftSlot(def: ShiftDef, ramadan: boolean,
  date: string): ShiftSlot {
  if (!ramadan) return def.slot;
  const cut = timeParamsOn(date).ramadanReductionMinutes.v;
  return { ...def.slot, end: def.slot.end - cut };
}

export function partsFor(def: ShiftDef, ramadan: boolean, date: string):
  { start: number; end: number }[] {
  if (!ramadan) return def.parts;
  const cut = timeParamsOn(date).ramadanReductionMinutes.v;
  return def.parts.map((p, i) => i === def.parts.length - 1
    ? { ...p, end: p.end - cut } : p);
}

export const netMinutes = (s: ShiftSlot): number =>
  s.end - s.start - s.breakMinutes;

export const clock = (m: number): string => `${String(Math.floor(m / 60) %
  24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** "08:00 to 17:00", or "08:00 to 12:00 and 16:00 to 20:00". */
export function hoursText(def: ShiftDef, ramadan: boolean, date: string):
  string {
  return partsFor(def, ramadan, date).map((p) =>
    `${clock(p.start)} to ${clock(p.end)}`).join(" and ");
}

export const hoursOf = (m: number): string => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h ${String(r).padStart(2, "0")}m`;
};

/* ------------------------------ patterns ------------------------- */

export type PatternKind = "fixed" | "rotating" | "split" | "night";

export interface PatternDef {
  id: string;
  name: string;
  kind: PatternKind;
  /** One entry per week of the cycle, Monday first; null is off. */
  weeks: (string | null)[][];
  note: string;
}

const D = "S-DAY";
const wk = (...x: (string | null)[]): (string | null)[] =>
  [...x, null, null];
const five = (s: string): (string | null)[] => wk(s, s, s, s, s);

export const PATTERNS: readonly PatternDef[] = [
  { id: "P-FIXED", name: "Fixed day", kind: "fixed",
    weeks: [five(D)],
    note: "Monday to Friday, 08:00 to 17:00. Saturday and Sunday off." },
  { id: "P-ROT3", name: "Branch rotation, 3 weeks", kind: "rotating",
    weeks: [five("S-EARLY"), five(D), five("S-LATE")],
    note: "Early, then day, then late, a week each. Two people on " +
      "different weeks cover each other." },
  { id: "P-PAYLATE", name: "Payments cut-off, 2 weeks", kind: "rotating",
    weeks: [wk(D, D, D, "S-LATE", D), five(D)],
    note: "Thursday late every other week for the payments cut-off." },
  { id: "P-SPLIT", name: "Split counter", kind: "split",
    weeks: [five("S-SPLIT")],
    note: "08:00 to 12:00 and 16:00 to 20:00, unpaid gap between." },
  { id: "P-NIGHT", name: "Night window, 2 weeks", kind: "night",
    weeks: [wk(D, D, D, D, "S-NIGHT"), five(D)],
    note: "Friday night 22:00 to 06:00 every other week (upgrade " +
      "window); the night belongs to the Friday it starts." },
];

export const patternDef = (id: string): PatternDef => {
  const p = PATTERNS.find((x) => x.id === id);
  if (p === undefined) throw new Error(`PATTERN_UNKNOWN ${id}`);
  return p;
};

/** Monday first: 0 Monday .. 6 Sunday. */
export const dow = (date: string): number => (weekday(date) + 6) % 7;
export const mondayOf = (date: string): string =>
  addDays(date, -dow(date));

export type Target = { type: "person"; id: string } |
  { type: "group"; branchId: string; role: RoleKey };

export interface PatternAssignment {
  id: string;
  target: Target;
  patternId: string;
  /** A Monday: week 0 of the cycle. */
  startMonday: string;
  /** Weeks into the cycle at the start (a person's own offset). */
  offsetWeeks: number;
  /** A group: each member after the first starts this many weeks on. */
  staggerWeeks: number;
}

export interface Person {
  id: string;
  name: string;
  branchId: string;
  role: RoleKey;
  /** Other roles this person is trained to cover. */
  canCover: RoleKey[];
}

/** The pattern shift a person has on a date, or null (off). */
export function patternShift(a: PatternAssignment, member: number,
  date: string): string | null {
  const p = patternDef(a.patternId);
  const weeks = Math.floor(daysBetween(a.startMonday, mondayOf(date)) / 7);
  const n = p.weeks.length;
  const i = (((weeks + a.offsetWeeks + a.staggerWeeks * member) % n) + n) % n;
  return p.weeks[i]![dow(date)] ?? null;
}

/** The assignment that governs a person: their own, else their group. */
export function governing(list: readonly PatternAssignment[],
  person: Person, group: readonly Person[]):
  { a: PatternAssignment; member: number } | null {
  const own = list.filter((x) => x.target.type === "person" &&
    x.target.id === person.id).at(-1);
  if (own !== undefined) return { a: own, member: 0 };
  const mine = list.filter((x) => x.target.type === "group" &&
    x.target.branchId === person.branchId &&
    x.target.role === person.role).at(-1);
  if (mine === undefined) return null;
  const hasOwn = (x: Person): boolean => list.some((y) =>
    y.target.type === "person" && y.target.id === x.id);
  const mates = group.filter((x) => x.branchId === person.branchId &&
    x.role === person.role && !hasOwn(x)).map((x) => x.id).sort();
  return { a: mine, member: Math.max(0, mates.indexOf(person.id)) };
}

/* ------------------------------ the roster ----------------------- */

export type CellKind = "shift" | "off" | "rest" | "leave" | "holiday" |
  "away";
export type CellSrc = "pattern" | "edit" | "open" | "swap" | "loan" |
  "auto";

export interface ShiftCell {
  date: string;
  kind: CellKind;
  shiftId: string | null;
  /** Where the person works that day (a loan moves it). */
  branchId: string;
  /** The role filled that day (a cover moves it). */
  asRole: RoleKey;
  ramadan: boolean;
  /** Leave still waiting for a decision. */
  pending: boolean;
  /** Leave covers the date, even when a hand edit puts a shift on it. */
  onLeave: boolean;
  holiday: string | null;
  src: CellSrc;
}

export interface RosterRow { employeeId: string; cells: ShiftCell[] }

/** A hand edit, an open shift given out, a swap, a loan or an auto fill. */
export interface Edit {
  shiftId: string | null;
  branchId?: string;
  asRole?: RoleKey;
  src: CellSrc;
}

export const editKey = (employeeId: string, date: string): string =>
  `${employeeId}|${date}`;

export interface LeaveSpan { employeeId: string; from: string; to: string;
  pending: boolean }

export interface BuildInput {
  people: readonly Person[];
  assignments: readonly PatternAssignment[];
  from: string;
  weeks: number;
  ramadan: Ramadan | null;
  leave: readonly LeaveSpan[];
  holidayOn: (date: string) => string | null;
  isWorkDay: (date: string) => boolean;
  edits: Readonly<Record<string, Edit>>;
  /** `<id>|<date>` the person said they cannot work. */
  unavailable: ReadonlySet<string>;
}

export const datesOf = (from: string, weeks: number): string[] =>
  Array.from({ length: weeks * 7 }, (_, i) => addDays(from, i));

function cellOf(i: BuildInput, p: Person, date: string,
  pat: string | null): ShiftCell {
  const ramadan = inRamadan(date, i.ramadan);
  const leave = i.leave.find((l) => l.employeeId === p.id &&
    l.from <= date && date <= l.to);
  const onLeave = leave !== undefined && i.isWorkDay(date);
  const hol = i.holidayOn(date);
  const base = { date, shiftId: null as string | null,
    branchId: p.branchId, asRole: p.role, ramadan, pending: false,
    onLeave, holiday: hol, src: "pattern" as CellSrc };
  const e = i.edits[editKey(p.id, date)];
  if (e !== undefined) {
    return { ...base, kind: e.shiftId === null ? "off" : "shift",
      shiftId: e.shiftId, branchId: e.branchId ?? p.branchId,
      asRole: e.asRole ?? p.role, src: e.src,
      pending: onLeave && leave.pending };
  }
  if (onLeave) return { ...base, kind: "leave", pending: leave.pending };
  if (!i.isWorkDay(date)) return { ...base, kind: "rest" };
  if (hol !== null) return { ...base, kind: "holiday" };
  if (i.unavailable.has(editKey(p.id, date)) && pat !== null) {
    return { ...base, kind: "away" };
  }
  return pat === null ? { ...base, kind: "off" }
    : { ...base, kind: "shift", shiftId: pat };
}

/** Everyone's cells for the weeks: patterns, then leave, then edits. */
export function buildShiftRoster(i: BuildInput): RosterRow[] {
  const dates = datesOf(i.from, i.weeks);
  return i.people.map((p) => {
    const g = governing(i.assignments, p, i.people);
    return { employeeId: p.id, cells: dates.map((d) => cellOf(i, p, d,
      g === null ? null : patternShift(g.a, g.member, d))) };
  });
}

export const cellAt = (rows: readonly RosterRow[], id: string,
  date: string): ShiftCell | undefined =>
  rows.find((r) => r.employeeId === id)?.cells.find((c) =>
    c.date === date);
