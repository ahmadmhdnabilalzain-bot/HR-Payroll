import type { Role } from "../demo/state";
import { mirrorHireplus, HIREPLUS_OFF, type HirePlusId, type HirePlusOn }
  from "./mirror";

/**
 * The hiring extras' switches: one slice. Every change names who, their
 * role and the demo's date, and has an undo. Only HR and the General
 * manager flip them; any other role's edit is refused (no state change,
 * so no audit line).
 */
export interface HireEdit {
  id: number;
  feature: HirePlusId;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  undone: boolean;
}

export interface HirePlusSlice {
  hireOn: HirePlusOn;
  hireLog: HireEdit[];
  nextHireEdit: number;
}

export type HirePlusAction =
  | { type: "hireplus-switch"; feature: HirePlusId; on: boolean;
    by: string; role: Role; at: string }
  | { type: "hireplus-switch-undo"; id: number };

export const HIREPLUS_INITIAL: HirePlusSlice = {
  hireOn: { ...HIREPLUS_OFF }, hireLog: [], nextHireEdit: 1 };

export function reduceHirePlus<S extends HirePlusSlice>(s: S,
  a: HirePlusAction): S {
  if (a.type === "hireplus-switch") {
    if (s.hireOn[a.feature] === a.on) return s;
    if (a.role !== "hr" && a.role !== "gm") return s;
    const hireOn = { ...s.hireOn, [a.feature]: a.on };
    mirrorHireplus(hireOn);
    return { ...s, hireOn, nextHireEdit: s.nextHireEdit + 1,
      hireLog: [{ id: s.nextHireEdit, feature: a.feature, on: a.on,
        by: a.by, role: a.role, at: a.at, undone: false },
      ...s.hireLog] };
  }
  const e = s.hireLog.find((x) => x.id === a.id);
  if (e === undefined || e.undone) return s;
  const latest = s.hireLog.find((x) => x.feature === e.feature &&
    !x.undone);
  if (latest?.id !== e.id) return s;
  const hireOn = { ...s.hireOn, [e.feature]: !e.on };
  mirrorHireplus(hireOn);
  return { ...s, hireOn, hireLog: s.hireLog.map((x) =>
    x.id === a.id ? { ...x, undone: true } : x) };
}
