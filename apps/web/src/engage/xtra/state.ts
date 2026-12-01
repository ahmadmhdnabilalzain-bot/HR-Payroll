import type { Role } from "../../demo/state";
import { mirrorXtra, XTRA_OFF, XTRA_IDS, type XtraId, type XtraOn }
  from "./mirror";

/**
 * The Setup switches of the two extras. One slice; every change names who,
 * their role and the demo's date, and can be undone. HR and the General
 * manager flip them. A switch that is already in that state is a no-op.
 */
export interface XtraEdit {
  id: number;
  feature: XtraId;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  undone: boolean;
}

export interface XtraSwitchSlice {
  xtraOn: XtraOn;
  xtraLog: XtraEdit[];
  nextXtraEdit: number;
}

export type XtraSwitchAction =
  | { type: "xtra-switch"; feature: XtraId; on: boolean; by: string;
    role: Role; at: string }
  | { type: "xtra-switch-undo"; id: number; by: string; role: Role;
    at: string };

export const XTRA_SWITCH_INITIAL: XtraSwitchSlice = {
  xtraOn: { ...XTRA_OFF }, xtraLog: [], nextXtraEdit: 1 };

export function reduceXtraSwitch<S extends XtraSwitchSlice>(s: S,
  a: XtraSwitchAction): S {
  if (a.type === "xtra-switch") {
    if (!XTRA_IDS.includes(a.feature)) return s;
    if (s.xtraOn[a.feature] === a.on) return s;
    if (a.role !== "hr" && a.role !== "gm") return s;
    const xtraOn = { ...s.xtraOn, [a.feature]: a.on };
    mirrorXtra(xtraOn);
    return { ...s, xtraOn, nextXtraEdit: s.nextXtraEdit + 1,
      xtraLog: [{ id: s.nextXtraEdit, feature: a.feature, on: a.on,
        by: a.by, role: a.role, at: a.at, undone: false },
      ...s.xtraLog] };
  }
  if (a.role !== "hr" && a.role !== "gm") return s;
  const e = s.xtraLog.find((x) => x.id === a.id);
  if (e === undefined || e.undone) return s;
  const latest = s.xtraLog.find((x) => x.feature === e.feature &&
    !x.undone);
  if (latest?.id !== e.id) return s;
  const xtraOn = { ...s.xtraOn, [e.feature]: !e.on };
  mirrorXtra(xtraOn);
  return { ...s, xtraOn, xtraLog: s.xtraLog.map((x) =>
    x.id === a.id ? { ...x, undone: true } : x) };
}
