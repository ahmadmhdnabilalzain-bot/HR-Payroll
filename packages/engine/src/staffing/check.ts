/**
 * Staffing minimums (LEA-015): pure, whole numbers only, no clocks.
 * One day of one department is a list of the people rostered to work
 * and the ids of those of them on leave. A minimum is a count that must
 * stay at work: for the whole department, for one role or for one
 * shift. A day below a minimum is a flag for people to look at; it never
 * blocks a request.
 */

/** A person rostered to work on a day. */
export interface StaffingPerson {
  id: string;
  /** The role the person fills (a free key), or null when not known. */
  roleId: string | null;
  /** The shift the person works that day, or null when not known. */
  shiftId: string | null;
}

/** One department on one date. */
export interface StaffingDay {
  date: string;
  departmentId: string;
  /** Everyone in service in the department that day. */
  headcount: number;
  /** The people rostered to work (a shift, or a working day). */
  rostered: readonly StaffingPerson[];
  /** Ids of the rostered people on full-day leave. */
  onLeave: readonly string[];
}

/** How far a minimum reaches. */
export type StaffingScope = "department" | "role" | "shift";

/** At least `min` people at work: roleId and shiftId narrow it. */
export interface StaffingMinimum {
  departmentId: string;
  roleId: string | null;
  shiftId: string | null;
  min: number;
}

export interface StaffingFlag {
  code: "BELOW_MINIMUM";
  date: string;
  departmentId: string;
  scope: StaffingScope;
  roleId: string | null;
  shiftId: string | null;
  minimum: number;
  /** Rostered and not on leave. */
  available: number;
  /** How many more are needed: minimum - available, at least 1. */
  shortBy: number;
  headcount: number;
  rosteredIds: string[];
  onLeaveIds: string[];
}

/** A leave request seen as the days it would take someone off. */
export interface StaffingRequest {
  employeeId: string;
  dates: readonly string[];
}

export const scopeOf = (m: Pick<StaffingMinimum, "roleId" | "shiftId">):
  StaffingScope => m.shiftId !== null ? "shift"
  : m.roleId !== null ? "role" : "department";

const fits = (m: StaffingMinimum, p: StaffingPerson): boolean =>
  (m.roleId === null || p.roleId === m.roleId) &&
  (m.shiftId === null || p.shiftId === m.shiftId);

function flagFor(day: StaffingDay, m: StaffingMinimum,
  extraOff: ReadonlySet<string>): StaffingFlag | null {
  if (!Number.isInteger(m.min) || m.min < 0) return null;
  const off = new Set([...day.onLeave, ...extraOff]);
  const group = day.rostered.filter((p) => fits(m, p));
  const available = group.filter((p) => !off.has(p.id)).length;
  if (available >= m.min) return null;
  return { code: "BELOW_MINIMUM", date: day.date,
    departmentId: day.departmentId, scope: scopeOf(m), roleId: m.roleId,
    shiftId: m.shiftId, minimum: m.min, available,
    shortBy: m.min - available, headcount: day.headcount,
    rosteredIds: group.map((p) => p.id),
    onLeaveIds: group.filter((p) => off.has(p.id)).map((p) => p.id) };
}

const order = (a: StaffingFlag, b: StaffingFlag): number =>
  a.date.localeCompare(b.date) ||
  a.departmentId.localeCompare(b.departmentId) ||
  a.scope.localeCompare(b.scope) ||
  (a.roleId ?? "").localeCompare(b.roleId ?? "") ||
  (a.shiftId ?? "").localeCompare(b.shiftId ?? "");

/**
 * Every day and minimum where fewer people are at work than the
 * minimum. A day with nobody rostered counts: nobody at work is below
 * any minimum above zero. Sorted by date, then department.
 */
export function staffingCheck(days: readonly StaffingDay[],
  minimums: readonly StaffingMinimum[]): StaffingFlag[] {
  const none: ReadonlySet<string> = new Set();
  const out: StaffingFlag[] = [];
  for (const day of days) {
    for (const m of minimums) {
      if (m.departmentId !== day.departmentId) continue;
      const f = flagFor(day, m, none);
      if (f !== null) out.push(f);
    }
  }
  return out.sort(order);
}

/**
 * The flags a leave request would cause: for each requested date on
 * which the person is rostered and not already on leave, the minimums
 * that would be missed once the person is off (including a minimum
 * that is already missed, which the request makes no better). A
 * warning for the approver, never a refusal.
 */
export function staffingWouldBreach(days: readonly StaffingDay[],
  minimums: readonly StaffingMinimum[], req: StaffingRequest)
  : StaffingFlag[] {
  const dates = new Set(req.dates);
  const out: StaffingFlag[] = [];
  const me: ReadonlySet<string> = new Set([req.employeeId]);
  for (const day of days) {
    if (!dates.has(day.date)) continue;
    const mine = day.rostered.find((p) => p.id === req.employeeId);
    if (mine === undefined || day.onLeave.includes(req.employeeId)) {
      continue;
    }
    for (const m of minimums) {
      if (m.departmentId !== day.departmentId || !fits(m, mine)) continue;
      const f = flagFor(day, m, me);
      if (f !== null) out.push(f);
    }
  }
  return out.sort(order);
}
