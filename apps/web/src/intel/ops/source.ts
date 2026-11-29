import type { DemoData } from "../../demo/data/types";
import type { TimeData } from "../../demo/data/time-types";
import type { Person } from "../../demo/data/people-types";
import type { OpsSettings } from "../../demo/intel-ops-state";
import type { DemoState } from "../../demo/state";
import { personFor, requestRows } from "../../demo/time-off";
import { seatOf } from "../../nav/seats";
import { tasksOf, type TaskView } from "../../ops/model";
import type { Viewer } from "./access";
import type { ClashRules } from "./clash";

/**
 * Everything the pack's models read, gathered once: the app's own
 * records (people, tasks, leave) and the pack's settings. Pure given
 * the data, the state and the Time data, so a unit test reads the same
 * picture the screens show. Nothing here reads outside the app.
 */
export interface Ctx {
  d: DemoData;
  s: DemoState;
  asOf: string;
  set: OpsSettings;
  viewer: Viewer;
  /** Everyone not left, in roster order. */
  staff: readonly Person[];
  tasks: readonly TaskView[];
  /** People on booked leave on the demo's today. */
  away: ReadonlySet<string>;
  name(id: string): string;
  person(id: string): Person | undefined;
  /** Booked leave, every span. */
  leave: readonly { employeeId: string; startDate: string;
    endDate: string }[];
}

export function viewerOf(d: DemoData, s: DemoState): Viewer {
  const me = personFor(d, s.role);
  const seat = seatOf(s);
  return { role: s.role, me, readOnly: s.readOnly, grants: seat.grants,
    reports: new Set(d.people.people().filter((p) => p.approverId === me)
      .map((p) => p.id)) };
}

export function ctxOf(d: DemoData, s: DemoState, t: TimeData | null): Ctx {
  const asOf = d.people.asOf;
  const all = d.people.people();
  const byId = new Map(all.map((p) => [p.id, p]));
  const leave = requestRows(d, s).filter((r) => r.state === "booked")
    .map((r) => ({ employeeId: r.employeeId, startDate: r.startDate,
      endDate: r.endDate }));
  const away = new Set(leave.filter((l) => l.startDate <= asOf &&
    l.endDate >= asOf).map((l) => l.employeeId));
  return { d, s, asOf, set: s.ops.settings, viewer: viewerOf(d, s),
    staff: all.filter((p) => p.status !== "left"),
    tasks: t === null ? [] : tasksOf(t, s), away, leave,
    name: (id) => byId.get(id)?.name.en ?? id,
    person: (id) => byId.get(id) };
}

/** The calendar rules the clash checker reads, from the company. */
export function clashRulesOf(c: Ctx): ClashRules {
  const drop = new Set(c.set.holidayDrop);
  const holidays = [...c.d.intelOps.holidays, ...c.set.holidayAdd]
    .filter((h) => !drop.has(h.id));
  return { holidays, ramadan: c.s.shifts.ramadan,
    ramadanCut: c.d.intelOps.ramadanCut(c.s.shifts.ramadan?.from ?? c.asOf),
    dayEnd: DAY_END, prayer: c.set.prayer, leave: c.leave };
}

/** The standard day shift ends at 17:00 (Shifts, "Day"). */
export const DAY_END = "17:00";

/** Add days to an ISO date (UTC, no clock). */
export function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const daysBetweenIso = (a: string, b: string): number =>
  Math.round((Date.parse(`${b}T00:00:00Z`) -
    Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** The median of numbers, or null when there are none. */
export function median(xs: readonly number[]): number | null {
  if (xs.length === 0) return null;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 === 1 ? a[m]! : (a[m - 1]! + a[m]!) / 2;
}
