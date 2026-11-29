import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { MICRO_TRAININGS, type MicroTraining } from "../data";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";

import { IDEA } from "./id";

export { IDEA };

/** The smallest group a count is shown for to a viewer who is not
 * shown names (a line manager). HR and the General manager are shown
 * names, so a small department is no secret from them. */
export const GROUP_MIN = 5;

/** Every working seat sees its own list; only HR, the General manager
 * and a line manager also see counts. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly;

export interface DeptCount {
  department: string;
  confirmed: number;
  total: number;
}

export interface Progress {
  training: MicroTraining;
  /** The viewer's own confirmation, or null. */
  mine: DeskEntry | null;
  confirmed: number;
  total: number;
  /** Counts are hidden: the group is under five (a manager's team). */
  masked: boolean;
  byDept: DeptCount[];
  /** Names of people who have not confirmed: HR and the General
   * manager only, otherwise empty. */
  missing: string[];
}

/** People a viewer sees counts for: everyone to HR and the General
 * manager, the line manager's own reports to a manager, none else. */
function scopeOf(c: DeskCtx): readonly string[] | null {
  const v = c.viewer;
  if (v.readOnly) return null;
  if (isOffice(v)) return c.staff.map((p) => p.id);
  if (v.role === "manager") return [...v.reports];
  return null;
}

export function progressOf(c: DeskCtx, s: DeskSlice): Progress[] {
  const scope = scopeOf(c);
  const staff = new Set(c.staff.map((p) => p.id));
  return MICRO_TRAININGS.map((training) => {
    const done = new Map<string, DeskEntry>();
    for (const e of entriesOf(s, IDEA, "safety-confirm")) {
      if (e.ref === training.id && staff.has(e.by)) done.set(e.by, e);
    }
    const mine = done.get(c.viewer.me) ?? null;
    const inScope = scope === null ? [] : scope.filter((id) =>
      staff.has(id));
    const office = isOffice(c.viewer);
    const masked = !office && inScope.length < GROUP_MIN;
    const depts = new Map<string, string[]>();
    for (const id of inScope) {
      const p = c.person(id);
      if (p === undefined) continue;
      depts.set(p.department.en, [...(depts.get(p.department.en) ?? []),
        id]);
    }
    const byDept = office ? [...depts].map(([department, ids]):
    DeptCount => ({ department, total: ids.length,
      confirmed: ids.filter((id) => done.has(id)).length })).sort((a, b) =>
      a.department.localeCompare(b.department)) : [];
    return { training, mine, total: inScope.length, masked,
      confirmed: inScope.filter((id) => done.has(id)).length, byDept,
      missing: office ? inScope.filter((id) => !done.has(id))
        .map((id) => c.name(id)).sort() : [] };
  });
}

export const trainingById = (id: string): MicroTraining | undefined =>
  MICRO_TRAININGS.find((t) => t.id === id);

/** "3 of 28", or the words that say the count is held back. */
export const countWords = (n: number, total: number, masked: boolean)
  : string => masked ? "Fewer than five people: count not shown"
  : `${String(n)} of ${String(total)}`;
