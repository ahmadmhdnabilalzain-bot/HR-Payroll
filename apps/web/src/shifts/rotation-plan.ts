import type { DemoData } from "../demo/data/types";
import type { Edit, Gap, Person, RoleKey, ShiftWarning }
  from "../demo/data/shifts-types";
import { cellFor, isPublished, type ShiftsView } from "./model";
import {
  generateRotation,
  toWrite,
  type Entry,
  type Generated,
  type Skip,
} from "./rotation";
import type { ExtraEntry } from "./explain";

/**
 * A rotation worked out against the roster as it is: who is in the
 * team, which days are left alone (leave, a day the person cannot work,
 * a public holiday, a week already published), what would be written,
 * and what that does to coverage, the checks and extra pay. Pure; the
 * screen shows it and the ops write it as a draft.
 */
export interface PlanInput {
  cycle: readonly (string | null)[];
  branchId: string;
  /** One role at the branch, or everyone based there. */
  role: RoleKey | "all";
  from: string;
  weeks: number;
  /** Days between one person's place in the cycle and the next. */
  stagger: number;
  /** Where the first person starts in the cycle. */
  base: number;
  maxConsecutive: number;
}

export interface Plan {
  people: Person[];
  dates: string[];
  /** Weeks left alone because they are published already. */
  publishedWeeks: string[];
  gen: Generated;
  writes: Entry[];
  skips: Record<Skip, number>;
  gapHoursBefore: number;
  gapHoursAfter: number;
  newGaps: Gap[];
  newWarnings: ShiftWarning[];
  extras: ExtraEntry[];
  edits: Record<string, Edit>;
}

export const teamOf = (d: DemoData, branchId: string,
  role: RoleKey | "all"): Person[] => d.shifts.people.filter((x) =>
  x.branchId === branchId && (role === "all" || x.role === role));

const hoursIn = (gaps: readonly Gap[], branchId: string,
  dates: ReadonlySet<string>): number => gaps.filter((g) =>
  g.branchId === branchId && dates.has(g.date))
  .reduce((n, g) => n + g.hours, 0);

export function planRotation(d: DemoData, v: ShiftsView, i: PlanInput):
  Plan {
  const roster = new Set(d.shifts.lib.datesOf(d.shifts.from,
    d.shifts.weeks));
  const asked = d.shifts.lib.datesOf(i.from, Math.max(1, i.weeks))
    .filter((x) => roster.has(x));
  const published = (x: string): boolean => isPublished(v, d, i.branchId,
    d.shifts.lib.mondayOf(x)) || x <= d.shifts.asOf;
  const publishedWeeks = [...new Set(asked.filter(published).map((x) =>
    d.shifts.lib.mondayOf(x)))];
  const dates = asked.filter((x) => !published(x));
  const people = teamOf(d, i.branchId, i.role);
  const hours: Record<string, { start: number; end: number }> = {};
  for (const sh of d.shifts.shifts) {
    hours[sh.id] = { start: sh.slot.start, end: sh.slot.end };
  }
  const gen = generateRotation({ cycle: { days: i.cycle }, dates,
    members: people.map((p, k) => ({ id: p.id,
      offset: i.base + k * i.stagger })), hours,
  blocked: (id, date): Skip | null => {
    if (cellFor(v, id, date)?.onLeave === true) return "leave";
    if (v.away.has(`${id}|${date}`)) return "away";
    return d.shifts.holidayOn(date) !== null ? "holiday" : null;
  },
  isWorkDay: d.shifts.isWorkDay, maxConsecutive: i.maxConsecutive,
  minRestMinutes: v.settings.minRestMinutes });
  const writes = toWrite(gen.entries, (id, date) => {
    const c = cellFor(v, id, date);
    return c?.kind === "shift" ? c.shiftId : null;
  });
  const edits: Record<string, Edit> = {};
  for (const e of writes) {
    edits[`${e.employeeId}|${e.date}`] = { shiftId: e.shiftId, src: "edit" };
  }
  const skips: Record<Skip, number> = { leave: 0, away: 0, holiday: 0 };
  for (const e of gen.entries) if (e.skipped !== null) skips[e.skipped] += 1;
  const after = d.shifts.lib.build({ assignments: v.assignments,
    ramadan: v.s.ramadan, edits: { ...v.s.edits, ...edits },
    unavailable: v.away });
  const gapsAfter = d.shifts.lib.gaps(d.shifts.lib.grid(after,
    d.shifts.lib.datesOf(d.shifts.from, d.shifts.weeks)));
  const span = new Set(dates);
  const had = new Set(v.gaps.map((g) => g.id));
  const known = new Set(v.warnings.map((w) => w.id));
  const newWarnings: ShiftWarning[] = [];
  const extras: ExtraEntry[] = [];
  for (const p of people) {
    const cells = after.find((r) => r.employeeId === p.id)!.cells;
    newWarnings.push(...d.shifts.lib.checkPerson(p, cells, v.away,
      v.settings).filter((w) => !known.has(w.id)));
    extras.push({ name: p.name, extra: d.shifts.lib.extraPay(p.id,
      cells.filter((c) => span.has(c.date))) });
  }
  return { people, dates, publishedWeeks, gen, writes, skips,
    gapHoursBefore: hoursIn(v.gaps, i.branchId, span),
    gapHoursAfter: hoursIn(gapsAfter, i.branchId, span),
    newGaps: gapsAfter.filter((g) => !had.has(g.id) && span.has(g.date)),
    newWarnings, extras, edits };
}
