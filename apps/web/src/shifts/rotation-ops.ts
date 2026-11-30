import type { DemoData } from "../demo/data/types";
import { item, type Op, type RotRun, type RotTpl } from "../demo/shifts-state";
import type { T } from "../i18n/t";
import type { ShiftsView } from "./model";
import { audit, editOps, rosterAudit, type Doer, type Ids } from "./ops";
import type { Plan } from "./rotation-plan";

/**
 * What the rotation screens do, as ops (pure; the screens dispatch
 * them through `useShiftsAct`). A rotation goes onto the roster as a
 * draft: the days are written like any hand edit, each one tracked, and
 * the weeks are published later through the usual Publish button.
 */
export function applyRotationOps(d: DemoData, v: ShiftsView, ids: Ids,
  w: Doer, plan: Plan, tpl: { id: string; name: string }, branchId: string,
  from: string, weeks: number): Op[] {
  const ops = plan.writes.flatMap((e) => editOps(d, v, ids, w,
    e.employeeId, e.date, plan.edits[`${e.employeeId}|${e.date}`]!));
  const run: RotRun = { id: ids.take("rr"), templateId: tpl.id, branchId,
    from, weeks, people: plan.people.map((p) => p.id),
    days: plan.writes.length, by: w.by, on: w.on };
  return [...ops, { k: "push", f: "rotRuns", v: item(run) }, ids.op()];
}

export const applyAudit = (d: DemoData, tr: T, name: string,
  branchId: string, from: string, days: number) => rosterAudit(d,
  "time.rotation-applied", tr("rot.aApplied", { name, days,
    branch: d.shifts.branch(branchId).name,
    from: d.shifts.lib.dayWord(from) }), branchId,
  d.shifts.lib.mondayOf(from));

export function saveTplOps(ids: Ids, w: Doer, name: string, note: string,
  days: (string | null)[], clonedFrom: string | null): { ops: Op[];
  tpl: RotTpl } {
  const tpl: RotTpl = { id: ids.take("rot"), name, note, days, clonedFrom,
    by: w.by, on: w.on };
  return { tpl, ops: [{ k: "push", f: "tpls", v: item(tpl) }, ids.op()] };
}

export const tplAudit = (tr: T, action: "saved" | "cloned" | "removed",
  name: string, id: string) => audit(`time.rotation-${action}`,
  tr(action === "saved" ? "rot.aSaved" : action === "cloned"
    ? "rot.aCloned" : "rot.aRemoved", { name }), "pattern", id, name);
