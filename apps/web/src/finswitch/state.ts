import type { Role } from "../demo/state";
import { mirrorFin, FIN_OFF, type FinFeature, type FinOn } from "./mirror";

/**
 * The switches of the three finance features. One slice; every change
 * names who, their role and the demo's date, and has an undo. Off by
 * default, so the sample company's pages and goldens never move. HR and
 * the General manager flip them; anyone else's change is refused.
 */
export interface FinSwitchEdit {
  id: number;
  feature: FinFeature;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  undone: boolean;
}

export interface FinSwitchSlice {
  finOn: FinOn;
  finLog: FinSwitchEdit[];
  nextFinEdit: number;
}

export type FinSwitchAction =
  | { type: "fin-switch"; feature: FinFeature; on: boolean; by: string;
    role: Role; at: string }
  | { type: "fin-switch-undo"; id: number };

export const FIN_SWITCH_INITIAL: FinSwitchSlice = {
  finOn: { ...FIN_OFF }, finLog: [], nextFinEdit: 1 };

export function reduceFinSwitch<S extends FinSwitchSlice>(s: S,
  a: FinSwitchAction): S {
  if (a.type === "fin-switch") {
    if (s.finOn[a.feature] === a.on) return s;
    if (a.role !== "hr" && a.role !== "gm") return s;
    const finOn = { ...s.finOn, [a.feature]: a.on };
    mirrorFin(finOn);
    return { ...s, finOn, nextFinEdit: s.nextFinEdit + 1,
      finLog: [{ id: s.nextFinEdit, feature: a.feature, on: a.on,
        by: a.by, role: a.role, at: a.at, undone: false },
      ...s.finLog] };
  }
  const e = s.finLog.find((x) => x.id === a.id);
  if (e === undefined || e.undone) return s;
  const latest = s.finLog.find((x) => x.feature === e.feature &&
    !x.undone);
  if (latest?.id !== e.id) return s;
  const finOn = { ...s.finOn, [e.feature]: !e.on };
  mirrorFin(finOn);
  return { ...s, finOn, finLog: s.finLog.map((x) =>
    x.id === a.id ? { ...x, undone: true } : x) };
}
