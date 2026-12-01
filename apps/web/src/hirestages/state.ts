import { hireplusOn } from "../hireplus/mirror";
import type { Role } from "../demo/state";
import { applyOp, canUndo, placesOf, setsOf, type StageEntry,
  type StageOp } from "./model";

/**
 * Custom hiring stages: one slice, an append-only log with undo. Only
 * HR edits: any other role's change is refused (same state object, so no
 * audit line). A refused change is the same state too.
 */
export interface StagesSlice {
  stageLog: StageEntry[];
  nextStage: number;
}

export const STAGES_INITIAL: StagesSlice = { stageLog: [], nextStage: 1 };

export type StagesAction =
  | { type: "stages-edit"; key: string; op: StageOp; by: string;
    role: Role; on: string }
  | { type: "stages-undo"; id: number; by: string; role: Role; on: string };

export const STAGES_TYPES = { "stages-edit": true, "stages-undo": true } as
  const;

export function reduceStages<S extends StagesSlice>(s: S,
  a: StagesAction): S {
  if (!hireplusOn("stages")) return s;
  if (a.role !== "hr") return s;
  if (a.type === "stages-undo") {
    const e = s.stageLog.find((x) => x.id === a.id);
    if (e === undefined || !canUndo(e, s.stageLog)) return s;
    return { ...s, stageLog: s.stageLog.map((x) => x.id === a.id
      ? { ...x, undone: true } : x) };
  }
  const live = s.stageLog.filter((x) => !x.undone);
  const sets = setsOf(live);
  const seq = s.nextStage;
  const op = a.op;
  if (op.k === "place") {
    const stages = sets[a.key];
    if (stages === undefined || !stages.some((x) => x.id === op.to)) {
      return s;
    }
    if (placesOf(live).get(op.candId) === op.to) return s;
  } else if (applyOp(sets[a.key], op, seq) === null) {
    return s;
  }
  const entry: StageEntry = { id: seq, key: a.key, op, by: a.by,
    role: a.role, on: a.on, undone: false };
  return { ...s, stageLog: [...s.stageLog, entry], nextStage: seq + 1 };
}
