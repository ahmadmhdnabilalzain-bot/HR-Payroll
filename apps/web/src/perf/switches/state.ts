import type { Role } from "../../demo/state";
import { mirrorPerf, PERF_OFF, type PerfId, type PerfOn } from "./mirror";

/**
 * The switches of the four performance extras. One slice. Every change
 * names who, their role and the demo's date, and has an undo. Only HR
 * and the General manager may change a switch; the reducer ignores any
 * other role, so a seat cannot turn a feature on by sending an action.
 */
export interface PerfSwitchEdit {
  id: number;
  feature: PerfId;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  undone: boolean;
}

export interface PerfSwitchSlice {
  perfOn: PerfOn;
  perfLog: PerfSwitchEdit[];
  nextPerfEdit: number;
}

export type PerfSwitchAction =
  | { type: "perf-switch"; feature: PerfId; on: boolean; by: string;
    role: Role; at: string }
  | { type: "perf-switch-undo"; id: number; role: Role };

export const PERF_SWITCH_INITIAL: PerfSwitchSlice = {
  perfOn: { ...PERF_OFF }, perfLog: [], nextPerfEdit: 1,
};

export function reducePerfSwitch<S extends PerfSwitchSlice>(s: S,
  a: PerfSwitchAction): S {
  if (a.type === "perf-switch") {
    if (s.perfOn[a.feature] === a.on) return s;
    if (a.role !== "hr" && a.role !== "gm") return s;
    const perfOn = { ...s.perfOn, [a.feature]: a.on };
    mirrorPerf(perfOn);
    return { ...s, perfOn, nextPerfEdit: s.nextPerfEdit + 1,
      perfLog: [{ id: s.nextPerfEdit, feature: a.feature, on: a.on,
        by: a.by, role: a.role, at: a.at, undone: false },
      ...s.perfLog] };
  }
  if (a.role !== "hr" && a.role !== "gm") return s;
  const e = s.perfLog.find((x) => x.id === a.id);
  if (e === undefined || e.undone) return s;
  // Only the latest change to a feature can be taken back.
  const latest = s.perfLog.find((x) => x.feature === e.feature &&
    !x.undone);
  if (latest?.id !== e.id) return s;
  const perfOn = { ...s.perfOn, [e.feature]: !e.on };
  mirrorPerf(perfOn);
  return { ...s, perfOn, perfLog: s.perfLog.map((x) =>
    x.id === a.id ? { ...x, undone: true } : x) };
}
