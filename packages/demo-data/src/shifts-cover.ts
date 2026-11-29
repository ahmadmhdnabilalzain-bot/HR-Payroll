/**
 * Shifts: coverage (minimum and maximum heads per role per hour),
 * gaps and over-cover, suggestions to fill a gap, a checked placement
 * (claim or swap) and the automatic schedule a manager reviews. Pure.
 */
import { fils, type Fils } from "@payroll/engine";
import {
  cellAt,
  dow,
  partsFor,
  shiftDef,
  type Edit,
  type Person,
  type RoleKey,
  type ShiftCell,
  type RosterRow,
} from "./shifts-core";
import {
  checkPerson,
  costOfChange,
  dayWord,
  type ExtraPay,
  type ShiftSettings,
  type ShiftWarning,
} from "./shifts-rules";
import type { DemoEmployee } from "./types";

export interface CoverageRule {
  id: string;
  branchId: string;
  role: RoleKey;
  label: string;
  /** Monday is 0. */
  days: number[];
  /** Minutes from midnight. */
  from: number;
  to: number;
  min: number;
  max: number;
}

export interface Ctx {
  people: readonly Person[];
  employees: ReadonlyMap<string, DemoEmployee>;
  rows: readonly RosterRow[];
  rules: readonly CoverageRule[];
  settings: ShiftSettings;
  unavailable: ReadonlySet<string>;
  holidayOn: (date: string) => string | null;
  isWorkDay: (date: string) => boolean;
}

export type CoverState = "gap" | "ok" | "over";

export interface CoverCell {
  ruleId: string;
  date: string;
  /** The hour starting at this many minutes from midnight. */
  at: number;
  have: number;
  min: number;
  max: number;
  status: CoverState;
  who: string[];
}

const covers = (c: ShiftCell, at: number): boolean => c.kind === "shift" &&
  c.shiftId !== null && partsFor(shiftDef(c.shiftId), c.ramadan, c.date)
  .some((p) => p.start <= at && p.end >= at + 60);

/** Hour by hour heads against the rules, on the dates asked for. */
export function coverageGrid(rules: readonly CoverageRule[],
  rows: readonly RosterRow[], dates: readonly string[],
  holidayOn: (d: string) => string | null): CoverCell[] {
  const out: CoverCell[] = [];
  for (const r of rules) {
    for (const date of dates) {
      if (!r.days.includes(dow(date)) || holidayOn(date) !== null) continue;
      const mine = rows.flatMap((x) => {
        const c = x.cells.find((y) => y.date === date);
        return c !== undefined && c.branchId === r.branchId &&
          c.asRole === r.role ? [{ id: x.employeeId, c }] : [];
      });
      for (let at = Math.floor(r.from / 60) * 60; at < r.to; at += 60) {
        const who = mine.filter((m) => covers(m.c, at)).map((m) => m.id);
        const have = who.length;
        out.push({ ruleId: r.id, date, at, have, min: r.min, max: r.max,
          who, status: have < r.min ? "gap" : have > r.max ? "over"
            : "ok" });
      }
    }
  }
  return out;
}

export interface Gap {
  /** `gap:<rule>:<date>:<from>`: the item page's id. */
  id: string;
  ruleId: string;
  branchId: string;
  role: RoleKey;
  date: string;
  from: number;
  to: number;
  have: number;
  min: number;
  hours: number;
  label: string;
}

/** Runs of hours short of the minimum, as one gap each. */
export function gapsOf(grid: readonly CoverCell[],
  rules: readonly CoverageRule[], status: CoverState = "gap"): Gap[] {
  const out: Gap[] = [];
  for (const c of grid) {
    if (c.status !== status) continue;
    const r = rules.find((x) => x.id === c.ruleId)!;
    const last = out[out.length - 1];
    if (last !== undefined && last.ruleId === c.ruleId &&
      last.date === c.date && last.to === c.at && last.have === c.have) {
      last.to = c.at + 60;
      last.hours += 1;
      continue;
    }
    out.push({ id: `${status === "gap" ? "gap" : "over"}:${c.ruleId}:` +
      `${c.date}:${c.at}`, ruleId: c.ruleId, branchId: r.branchId,
    role: r.role, date: c.date, from: c.at, to: c.at + 60, have: c.have,
    min: status === "gap" ? c.min : c.max, hours: 1, label: r.label });
  }
  return out;
}

export const hourWord = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60)
    .padStart(2, "0")}`;

export const gapWords = (g: Gap, over = false): string =>
  `${g.label}: ${dayWord(g.date)}, ${hourWord(g.from)} to ` +
  `${hourWord(g.to)}, ${String(g.have)} ${g.have === 1 ? "person" :
    "people"} where ${over ? "at most" : "at least"} ${String(g.min)} ` +
  `${over ? "is wanted" : "is needed"}`;

/* ---------------------------- placing someone -------------------- */

/** The roster with one cell put right: the person on that shift. */
export function place(rows: readonly RosterRow[], id: string, date: string,
  e: Edit, p: Person): RosterRow[] {
  return rows.map((r) => r.employeeId !== id ? r : { ...r,
    cells: r.cells.map((c): ShiftCell => c.date !== date ? c : {
      ...c, kind: e.shiftId === null ? "off" : "shift", shiftId: e.shiftId,
      branchId: e.branchId ?? p.branchId, asRole: e.asRole ?? p.role,
      src: e.src }) });
}

const cellsOf = (rows: readonly RosterRow[], id: string): ShiftCell[] =>
  rows.find((r) => r.employeeId === id)?.cells ?? [];

export interface Placement {
  warnings: ShiftWarning[];
  /** New warnings the placement causes (not there before). */
  added: ShiftWarning[];
  blocks: ShiftWarning[];
  cost: Fils;
  extra: ExtraPay;
  after: RosterRow[];
  newGaps: Gap[];
  gapsAfter: Gap[];
  gapHoursBefore: number;
  gapHoursAfter: number;
}

function gapHours(c: Ctx, rows: readonly RosterRow[], dates: string[]):
  { hours: number; gaps: Gap[] } {
  const gaps = gapsOf(coverageGrid(c.rules, rows, dates, c.holidayOn),
    c.rules);
  return { hours: gaps.reduce((n, g) => n + g.hours, 0), gaps };
}

/** What putting a person on a shift does: rules, cost and coverage. */
export function checkPlacement(c: Ctx, id: string, date: string,
  e: Edit): Placement {
  const p = c.people.find((x) => x.id === id)!;
  const emp = c.employees.get(id)!;
  const after = place(c.rows, id, date, e, p);
  const before = checkPerson(p, [...cellsOf(c.rows, id)], c.unavailable,
    c.settings);
  const now = checkPerson(p, [...cellsOf(after, id)], c.unavailable,
    c.settings);
  const known = new Set(before.map((w) => w.id));
  const added = now.filter((w) => !known.has(w.id));
  const cost = costOfChange(emp, cellsOf(c.rows, id), cellsOf(after, id));
  const was = gapHours(c, c.rows, [date]);
  const is = gapHours(c, after, [date]);
  const had = new Set(was.gaps.map((g) => g.id));
  return { warnings: now, added, blocks: added.filter((w) => w.hard),
    cost: cost.delta, extra: cost.after, after,
    newGaps: is.gaps.filter((g) => !had.has(g.id)), gapsAfter: is.gaps,
    gapHoursBefore: was.hours, gapHoursAfter: is.hours };
}

/* ------------------------------ suggestions ---------------------- */

export type Mode = "same-branch" | "loan" | "rest-day" | "stay-longer";

export interface Suggestion {
  gapId: string;
  employeeId: string;
  shiftId: string;
  mode: Mode;
  edit: Edit;
  remaining: number;
  netChange: number;
  newGaps: Gap[];
  cost: Fils;
  extra: ExtraPay;
  why: string[];
  warnings: ShiftWarning[];
}

export interface RuledOut { employeeId: string; why: string }

const WEEKDAY_SHIFTS = ["S-DAY", "S-EARLY", "S-LATE", "S-DAY-X2"];

function shiftsFor(c: Ctx, date: string): string[] {
  return c.isWorkDay(date) && c.holidayOn(date) === null
    ? WEEKDAY_SHIFTS : ["S-SAT"];
}

function suggestOne(c: Ctx, g: Gap, p: Person, shiftId: string,
  cur: ShiftCell): Suggestion | string {
  const edit: Edit = { shiftId, branchId: g.branchId, asRole: g.role,
    src: "auto" };
  const mode: Mode = shiftId === "S-DAY-X2" ? "stay-longer"
    : !c.isWorkDay(g.date) || c.holidayOn(g.date) !== null ? "rest-day"
      : p.branchId !== g.branchId ? "loan" : "same-branch";
  const pl = checkPlacement(c, p.id, g.date, edit);
  const allowed = new Set(mode === "stay-longer"
    ? ["SHIFT_OVER_NORMAL_HOURS", "WEEK_OVER_48_HOURS"] : []);
  const bad = pl.added.find((w) => !allowed.has(w.code) &&
    w.code !== "HOLIDAY_SHIFT");
  if (bad !== undefined) return bad.text;
  const remaining = pl.gapsAfter.filter((x) => x.ruleId === g.ruleId)
    .reduce((n, x) => n + Math.max(0, Math.min(x.to, g.to) -
      Math.max(x.from, g.from)) / 60, 0);
  if (g.hours - remaining < 1) {
    return "that shift does not cover the missing hours";
  }
  const why: string[] = [];
  why.push(mode === "loan" ? `Works at ${p.branchId === "hq" ?
    "head office" : "another branch"} today: a loan for the day`
    : mode === "same-branch" ? "Same branch, free to change shift"
      : mode === "rest-day" ? "Not rostered that day: rest-day work"
        : "Stays two hours longer: overtime");
  if (cur.kind === "shift" && cur.shiftId !== null &&
    cur.shiftId !== shiftId) {
    why.push(`Moves from ${shiftDef(cur.shiftId).label.toLowerCase()} ` +
      `to ${shiftDef(shiftId).label.toLowerCase()}`);
  }
  if (pl.newGaps.length > 0) {
    why.push(`Leaves ${String(pl.newGaps.length)} other ` +
      `${pl.newGaps.length === 1 ? "gap" : "gaps"} that day`);
  }
  return { gapId: g.id, employeeId: p.id, shiftId, mode, edit, remaining,
    netChange: pl.gapHoursAfter - pl.gapHoursBefore, newGaps: pl.newGaps,
    cost: pl.cost, extra: pl.extra, why, warnings: pl.warnings };
}

const MODE_ORDER: Record<Mode, number> = { "same-branch": 0, loan: 1,
  "rest-day": 2, "stay-longer": 3 };

/** The people who could fill a gap, best first, and who cannot. */
export function suggest(c: Ctx, g: Gap, limit = 5):
  { options: Suggestion[]; ruledOut: RuledOut[] } {
  const options: Suggestion[] = [];
  const ruledOut: RuledOut[] = [];
  for (const p of c.people) {
    if (p.role !== g.role && !p.canCover.includes(g.role)) continue;
    const cur = cellAt(c.rows, p.id, g.date);
    if (cur === undefined) continue;
    if (cur.onLeave) {
      ruledOut.push({ employeeId: p.id, why: "on leave that day" });
      continue;
    }
    if (c.unavailable.has(`${p.id}|${g.date}`)) {
      ruledOut.push({ employeeId: p.id,
        why: "said they cannot work that day" });
      continue;
    }
    if (cur.kind === "shift" && cur.branchId === g.branchId &&
      cur.asRole === g.role) continue;
    const found = shiftsFor(c, g.date).map((s) => suggestOne(c, g, p, s,
      cur));
    const good = found.filter((x): x is Suggestion =>
      typeof x !== "string");
    const best = good.sort((a, b) => a.remaining - b.remaining ||
      Number(a.cost - b.cost) || a.shiftId.localeCompare(b.shiftId))[0];
    if (best !== undefined) options.push(best);
    else {
      const why = found.find((x): x is string => typeof x === "string");
      ruledOut.push({ employeeId: p.id,
        why: why ?? "no shift fits" });
    }
  }
  options.sort((a, b) => a.remaining - b.remaining ||
    a.netChange - b.netChange || Number(a.cost - b.cost) ||
    MODE_ORDER[a.mode] - MODE_ORDER[b.mode] ||
    a.employeeId.localeCompare(b.employeeId));
  return { options: options.slice(0, limit), ruledOut };
}

/* ------------------------------ auto schedule -------------------- */

export interface AutoStep { gap: Gap; pick: Suggestion }
export interface AutoPlan {
  steps: AutoStep[];
  unfilled: Gap[];
  edits: Record<string, Edit>;
  /** Extra pay the plan adds (zero by design: it takes no overtime). */
  cost: Fils;
}

/**
 * Fill the gaps in date order with the best suggestion that closes
 * the gap, makes no new gap, and adds no overtime and no rest-day
 * pay. What it cannot close it lists. Nothing is saved: a manager
 * reviews the plan and accepts it.
 */
export function autoSchedule(c: Ctx, dates: string[], branchId: string):
  AutoPlan {
  let rows = c.rows;
  const steps: AutoStep[] = [];
  const unfilled: Gap[] = [];
  const edits: Record<string, Edit> = {};
  const todo = gapsOf(coverageGrid(c.rules.filter((r) =>
    r.branchId === branchId), rows, dates, c.holidayOn), c.rules);
  for (const g of todo) {
    const now: Ctx = { ...c, rows };
    const pick = suggest(now, g, 8).options.find((o) => o.remaining === 0 &&
      o.newGaps.length === 0 && o.cost === 0n && o.mode !== "stay-longer");
    if (pick === undefined) {
      unfilled.push(g);
      continue;
    }
    const p = c.people.find((x) => x.id === pick.employeeId)!;
    rows = place(rows, p.id, g.date, pick.edit, p);
    edits[`${p.id}|${g.date}`] = pick.edit;
    steps.push({ gap: g, pick });
  }
  return { steps, unfilled, edits, cost: fils(0n) };
}
