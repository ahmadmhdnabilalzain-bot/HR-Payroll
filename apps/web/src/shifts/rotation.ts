/**
 * Rotation templates: a named cycle of shift codes, one per day, and a
 * start offset per person. The generator is pure: it turns a template,
 * a run of dates and the people into roster entries, and says what it
 * skipped (leave, a day the person cannot work, a public holiday) and
 * what the cycle would do to rest (too many days in a row, too little
 * time between two shifts, a shift on a rest day). The checks use the
 * company's own limits; they tell, and never block. The cycle counts
 * calendar days, so leave or a holiday does not move it.
 */
export interface Cycle {
  /** One entry per day of the cycle: a shift id, or null for off. */
  days: readonly (string | null)[];
}

export interface Member { id: string; offset: number }

export type Skip = "leave" | "away" | "holiday";

export interface Entry {
  employeeId: string;
  date: string;
  /** The shift the cycle gives that day, or null for off. */
  shiftId: string | null;
  /** The day of the cycle it came from, from 0. */
  cycleDay: number;
  /** Why nothing is written for it, when that is so. */
  skipped: Skip | null;
}

export type IssueCode = "consecutive" | "rest" | "rest-day";

export interface Issue {
  employeeId: string;
  code: IssueCode;
  dates: string[];
  /** Days in a row, or minutes of rest, for the words the screen says. */
  amount: number;
}

export interface Hours { start: number; end: number }

export interface RotationInput {
  cycle: Cycle;
  /** Consecutive days; the first is day 0 of the cycle before offsets. */
  dates: readonly string[];
  members: readonly Member[];
  /** Shift id to its clock span (end past 1440 runs into the next day). */
  hours: Readonly<Record<string, Hours>>;
  blocked(id: string, date: string): Skip | null;
  isWorkDay(date: string): boolean;
  /** The most days in a row on shift before it is said. */
  maxConsecutive: number;
  /** The least minutes between two shifts on following days. */
  minRestMinutes: number;
}

export interface Generated { entries: Entry[]; issues: Issue[] }

/** A cycle day, wrapped (a negative offset wraps the same way). */
export const cycleDayOf = (index: number, offset: number, length: number):
  number => (((index + offset) % length) + length) % length;

/** Each person after the first starts `step` days further on. */
export const staggered = (ids: readonly string[], step: number,
  base = 0): Member[] => ids.map((id, i) => ({ id, offset: base + i * step }));

/** Minutes of rest between a shift and the next day's shift. */
export function restBetween(a: Hours, b: Hours): number {
  return a.end > 1440 ? b.start - (a.end - 1440) : 1440 - a.end + b.start;
}

function issuesFor(i: RotationInput, id: string, rows: Entry[]): Issue[] {
  const out: Issue[] = [];
  const on = (e: Entry | undefined): boolean => e !== undefined &&
    e.skipped === null && e.shiftId !== null;
  let run: string[] = [];
  const close = (): void => {
    if (run.length > i.maxConsecutive) {
      out.push({ employeeId: id, code: "consecutive", dates: run,
        amount: run.length });
    }
    run = [];
  };
  rows.forEach((e, k) => {
    if (on(e)) run.push(e.date); else close();
    const next = rows[k + 1];
    if (on(e) && on(next)) {
      const a = i.hours[e.shiftId!];
      const b = i.hours[next!.shiftId!];
      if (a !== undefined && b !== undefined &&
        restBetween(a, b) < i.minRestMinutes) {
        out.push({ employeeId: id, code: "rest",
          dates: [e.date, next!.date], amount: restBetween(a, b) });
      }
    }
    if (on(e) && !i.isWorkDay(e.date)) {
      out.push({ employeeId: id, code: "rest-day", dates: [e.date],
        amount: 0 });
    }
  });
  close();
  return out;
}

/** The roster entries a rotation gives each person, and what it says. */
export function generateRotation(i: RotationInput): Generated {
  const n = i.cycle.days.length;
  if (n === 0 || i.dates.length === 0) return { entries: [], issues: [] };
  const entries: Entry[] = [];
  const issues: Issue[] = [];
  for (const m of i.members) {
    const rows = i.dates.map((date, k): Entry => {
      const cycleDay = cycleDayOf(k, m.offset, n);
      return { employeeId: m.id, date, shiftId: i.cycle.days[cycleDay] ??
        null, cycleDay, skipped: i.blocked(m.id, date) };
    });
    entries.push(...rows);
    issues.push(...issuesFor(i, m.id, rows));
  }
  return { entries, issues };
}

/** What a cycle needs to be a cycle; null when it is fine. */
export function cycleProblem(days: readonly (string | null)[],
  known: readonly string[]): "short" | "long" | "no-shift" | "no-off" |
  "unknown" | null {
  if (days.length < 2) return "short";
  if (days.length > 28) return "long";
  if (days.every((x) => x === null)) return "no-shift";
  if (days.every((x) => x !== null)) return "no-off";
  if (days.some((x) => x !== null && !known.includes(x))) return "unknown";
  return null;
}

/** The entries to write: only the days that differ from the roster. */
export const toWrite = (entries: readonly Entry[],
  current: (id: string, date: string) => string | null): Entry[] =>
  entries.filter((e) => e.skipped === null &&
    current(e.employeeId, e.date) !== e.shiftId);
