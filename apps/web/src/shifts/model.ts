import type { Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type {
  AutoPlan,
  Ctx,
  Edit,
  Gap,
  PatternAssignment,
  Placement,
  RosterRow,
  ShiftCell,
  ShiftSettings,
  ShiftWarning,
  CoverCell,
  Person,
  LoanSeed,
} from "../demo/data/shifts-types";
import {
  pubKey,
  type ChangeReq,
  type ChangeVerdict,
  type Claim,
  type OpenMade,
  type ShiftsState,
  type SwapReq,
} from "../demo/shifts-state";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";

/**
 * The Shifts view, worked out once from the data and the demo's
 * choices (pure, so tests read what the screens show). The roster is
 * the patterns and leave, with each person's own "cannot work" dates,
 * then hand edits, open shifts given out and swaps.
 */

export interface OpenView {
  id: string;
  branchId: string;
  date: string;
  shiftId: string;
  role: OpenMade["role"];
  reason: string;
  gapId: string | null;
  claims: ClaimView[];
  /** The person whose claim was signed off, if any. */
  filledBy: string | null;
  /** True when the demo made it (it can be withdrawn). */
  made: boolean;
}

export interface ClaimView extends Claim {
  decided: ShiftsState["openDecided"][string] | null;
  /** True when the demo made it (it can be withdrawn). */
  made: boolean;
}

export interface SwapView extends SwapReq {
  decided: ShiftsState["swapDecided"][string] | null;
  made: boolean;
}

export interface ChangeView extends ChangeReq {
  decided: ChangeVerdict | null;
}

export interface ShiftsView {
  s: ShiftsState;
  assignments: PatternAssignment[];
  away: Set<string>;
  settings: ShiftSettings;
  rows: RosterRow[];
  dates: string[];
  ctx: Ctx;
  grid: CoverCell[];
  gaps: Gap[];
  overs: Gap[];
  warnings: ShiftWarning[];
  opens: OpenView[];
  swaps: SwapView[];
  changes: ChangeView[];
  loans: LoanSeed[];
}

const cache = new WeakMap<object, WeakMap<ShiftsState, ShiftsView>>();

export const awayKey = (id: string, date: string): string =>
  `${id}|${date}`;

export function buildView(d: DemoData, s: ShiftsState): ShiftsView {
  const per = cache.get(d.shifts) ?? new WeakMap<ShiftsState, ShiftsView>();
  cache.set(d.shifts, per);
  const hit = per.get(s);
  if (hit !== undefined) return hit;
  const x = d.shifts;
  const away = new Set([...x.seed.away.map((a) => awayKey(a.employeeId,
    a.date)).filter((k) => !s.awayDrop.includes(k)),
  ...Object.keys(s.awayAdd)]);
  const assignments = [...x.seed.assignments, ...s.assignAdd]
    .filter((a) => !s.assignDrop.includes(a.id));
  const settings = s.settings ?? x.defaultSettings();
  const edits = { ...s.edits };
  const rows = x.lib.build({ assignments, ramadan: s.ramadan, edits,
    unavailable: away });
  const dates = x.lib.datesOf(x.from, x.weeks);
  const ctx: Ctx = { people: x.people, employees: x.employees, rows,
    rules: x.rules, settings, unavailable: away, holidayOn: x.holidayOn,
    isWorkDay: x.isWorkDay };
  const grid = x.lib.grid(rows, dates);
  const warnings = x.people.flatMap((p) => x.lib.checkPerson(p,
    rows.find((r) => r.employeeId === p.id)!.cells, away, settings));
  const claims: ClaimView[] = [...s.claims.map((c) => ({ ...c, made: true })),
    ...x.seed.claims.map((c) => ({ ...c, made: false }))]
    .filter((c) => !s.claimGone.includes(c.id))
    .map((c) => ({ ...c, decided: s.openDecided[c.id] ?? null }));
  const opens = [...s.opens.map((o) => ({ ...o, made: true })),
    ...x.seed.open.map((o) => ({ ...o, gapId: null, made: false }))]
    .filter((o) => !s.openGone.includes(o.id)).map((o): OpenView => ({
      id: o.id, branchId: o.branchId, date: o.date, shiftId: o.shiftId,
      role: o.role, reason: o.reason, gapId: o.gapId, made: o.made,
      claims: claims.filter((c) => c.openId === o.id),
      filledBy: claims.find((c) => c.openId === o.id &&
        c.decided?.verdict === "sign-off")?.employeeId ?? null }));
  const swaps = [...s.swaps.map((w) => ({ ...w, made: true })),
    ...x.seed.swaps.map((w) => ({ ...w, made: false }))]
    .filter((w) => !s.swapGone.includes(w.id)).map((w): SwapView => ({
      ...w, decided: s.swapDecided[w.id] ?? null }));
  const changes = (s.changeReqs ?? []).map((c): ChangeView => ({ ...c,
    decided: s.changeDecided?.[c.id] ?? null }));
  const loans = [...x.seed.loans, ...s.loans].filter((l) =>
    !s.loanGone.includes(l.id));
  const v: ShiftsView = { s, assignments, away, settings, rows, dates, ctx,
    grid, gaps: x.lib.gaps(grid), overs: x.lib.gaps(grid, true), warnings,
    opens, swaps, changes, loans };
  per.set(s, v);
  return v;
}

/* ------------------------------ who may do what ------------------ */

export interface Scope {
  role: Role;
  me: string;
  /** Branches this person plans or watches. */
  branchIds: string[];
  /** Plan the roster of a branch (HR, and the branch's own manager). */
  canPlan(branchId: string): boolean;
  /** Sign off an open shift or a swap of a branch. */
  canDecide(branchId: string): boolean;
  /** Sees what shifts cost. */
  sawCost: boolean;
}

export function scopeOf(d: DemoData, s: Pick<DemoState, "role" |
  "readOnly">): Scope {
  const me = personFor(d, s.role);
  const all = d.shifts.branches.map((b) => b.id);
  const own = d.shifts.branches.filter((b) => b.managerId === me)
    .map((b) => b.id);
  const branchIds = s.role === "hr" || s.role === "gm" ? all
    : s.role === "manager" ? own : [];
  const may = (b: string): boolean => !s.readOnly &&
    (s.role === "hr" || (s.role === "manager" && own.includes(b)));
  return { role: s.role, me, branchIds, canPlan: may, canDecide: may,
    sawCost: s.role === "hr" || s.role === "gm" || s.role === "manager" };
}

/** Which people work at a branch (their home), in a steady order. */
export const peopleOf = (d: DemoData, branchId: string): Person[] =>
  d.shifts.people.filter((p) => p.branchId === branchId);

/** A cell of the roster (always there for a person and a date). */
export function cellFor(v: ShiftsView, id: string, date: string):
  ShiftCell | undefined {
  return v.rows.find((r) => r.employeeId === id)?.cells.find((c) =>
    c.date === date);
}

export const isPublished = (v: ShiftsView, d: DemoData, branchId: string,
  monday: string): boolean =>
  monday <= d.shifts.publishedUntil ||
  v.s.published[pubKey(branchId, monday)] !== undefined;

/* ------------------------------ checks --------------------------- */

export interface Check {
  ok: boolean;
  /** Plain words, why not. */
  blocks: string[];
  /** Said, but does not stop it. */
  notes: string[];
  cost: Fils;
  newGaps: Gap[];
  placement: Placement | null;
}

const NO_FILS = 0n as Fils;

/** May this person take this shift: availability, leave, rules, cost. */
export function claimCheck(d: DemoData, v: ShiftsView, o: { branchId: string;
  date: string; shiftId: string; role: OpenMade["role"] },
  employeeId: string): Check {
  const p = d.shifts.people.find((x) => x.id === employeeId);
  const cell = cellFor(v, employeeId, o.date);
  if (p === undefined || cell === undefined) {
    return { ok: false, blocks: ["This person is not on the roster."],
      notes: [], cost: NO_FILS, newGaps: [], placement: null };
  }
  const blocks: string[] = [];
  if (p.role !== o.role && !p.canCover.includes(o.role)) {
    blocks.push(`${p.name} is not trained for ${d.shifts.roleWord[o.role]
      .toLowerCase()}.`);
  }
  if (cell.onLeave) blocks.push(`${p.name} is on leave that day.`);
  if (v.away.has(awayKey(employeeId, o.date))) {
    blocks.push(`${p.name} said they cannot work that day.`);
  }
  const edit: Edit = { shiftId: o.shiftId, branchId: o.branchId,
    asRole: o.role, src: "open" };
  const pl = d.shifts.lib.placement(v.ctx, employeeId, o.date, edit);
  blocks.push(...pl.added.filter((w) => w.hard || w.basis === "rule pack")
    .map((w) => w.text));
  const notes = pl.added.filter((w) => !w.hard && w.basis !== "rule pack")
    .map((w) => w.text);
  return { ok: blocks.length === 0, blocks, notes, cost: pl.cost,
    newGaps: pl.newGaps, placement: pl };
}

/** The edit that puts a cell's shift on someone else (a swap). */
const takeOver = (c: ShiftCell): Edit => ({ shiftId: c.shiftId,
  branchId: c.branchId, asRole: c.asRole, src: "swap" });

/**
 * A swap: both people take the other's shift on the date. It cannot
 * be sent when a company setting or a rule-pack check would be newly
 * hit, or when it would add overtime or rest-day pay.
 */
export function swapCheck(d: DemoData, v: ShiftsView, fromId: string,
  toId: string, date: string): Check {
  const a = cellFor(v, fromId, date);
  const b = cellFor(v, toId, date);
  const name = (id: string): string => d.shifts.people.find((p) =>
    p.id === id)?.name ?? id;
  const blocks: string[] = [];
  if (a?.kind !== "shift" || b?.kind !== "shift") {
    return { ok: false, blocks: ["Both people need a shift on that day."],
      notes: [], cost: NO_FILS, newGaps: [], placement: null };
  }
  const first = d.shifts.lib.placement(v.ctx, fromId, date, takeOver(b));
  const second = d.shifts.lib.placement({ ...v.ctx, rows: first.after },
    toId, date, takeOver(a));
  const added = [...first.added, ...second.added];
  blocks.push(...added.map((w) => w.text));
  const cost = (first.cost + second.cost) as Fils;
  if (cost > 0n) {
    blocks.push(`The swap would add overtime or rest-day pay for ` +
      `${name(fromId)} or ${name(toId)}.`);
  }
  const gaps = second.newGaps.length > first.newGaps.length
    ? second.newGaps : first.newGaps;
  return { ok: blocks.length === 0, blocks, notes: gaps.length === 0 ? []
    : [`It would leave ${String(gaps.length)} coverage ` +
      `${gaps.length === 1 ? "gap" : "gaps"} that day.`], cost,
  newGaps: gaps, placement: second };
}

/** The roster as the plan would make it, for a manager to review. */
export function autoPlanFor(d: DemoData, v: ShiftsView, branchId: string):
  AutoPlan {
  return d.shifts.lib.auto(v.ctx, v.dates, branchId);
}
