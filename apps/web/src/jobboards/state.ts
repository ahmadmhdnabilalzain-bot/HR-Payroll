import type { Fils } from "@payroll/engine";
import { fils } from "@payroll/engine";
import { hireplusOn } from "../hireplus/mirror";
import type { MovesSlice } from "../demo/moves-state";
import { reduceRec, type RecSlice } from "../demo/recruiting-state";
import type { Role } from "../demo/state";
import { applicantOf, arrivalCount, connectorById, connectorIndex,
  sourceOf, type JbFail } from "./connectors";
import { latestStep, movedOn, receivedBatches, statusOf }
  from "./log";
import { BOARD_WORD } from "./words";

/**
 * Job-board steps for one open position on one Demo connector: an
 * append-only log in one slice. HR acts (the General manager reads and
 * cannot write). Every step names who, their role and the demo's date;
 * an undo is its own entry. A receive step creates its fictional
 * applicants through the recruiting reducer (source recorded as
 * "Job board: <connector name>"), so an undo of that step takes them
 * back too, as long as none of them has moved on the pipeline.
 */
export type Outcome = { ok: true } | { ok: false; reason: JbFail };

export type JbOp =
  | { kind: "publish"; reqKey: string; connectorId: string;
    outcome: Outcome }
  | { kind: "update"; reqKey: string; connectorId: string;
    outcome: Outcome }
  | { kind: "close"; reqKey: string; connectorId: string }
  | { kind: "receive"; reqKey: string; connectorId: string }
  | { kind: "cost"; reqKey: string; connectorId: string; amount: Fils }
  | { kind: "undo"; of: number };

export interface JbEntry {
  seq: number;
  op: JbOp;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
  /** For a receive step: the recruiting entries it made (cand-add). */
  recSeqs: number[];
}

export interface JbSlice {
  jbLog: JbEntry[];
  nextJb: number;
}

export type JbAction = { type: "jobboards"; op: JbOp; by: string;
  role: Role; on: string };

export const JB_INITIAL: JbSlice = { jbLog: [], nextJb: 1 };

/** Whether a step may be taken now, from the board's status. */
function allowed(log: JbEntry[], op: JbOp): boolean {
  if (op.kind === "undo") return false;
  const st = statusOf(log, op.reqKey, op.connectorId).status;
  switch (op.kind) {
    case "publish": return st !== "published";
    case "cost": return st !== "not-published";
    default: return st === "published";
  }
}

/** The entry an undo can take back: the position's and board's latest
 * step, and it is not already undone. */
function undoable(log: JbEntry[], of: number): JbEntry | null {
  const target = log.find((e) => e.seq === of);
  if (target === undefined || target.op.kind === "undo") return null;
  const op = target.op;
  const latest = latestStep(log, op.reqKey, op.connectorId);
  return latest?.seq === of ? target : null;
}

export function reduceJb<S extends JbSlice & RecSlice & MovesSlice>(s: S,
  a: JbAction): S {
  if (!hireplusOn("boards")) return s;
  if (a.role !== "hr") return s;
  const op = a.op;
  if (op.kind === "undo") return undoStep(s, a, op.of);
  const conn = connectorById(op.connectorId);
  if (conn === undefined || !allowed(s.jbLog, op)) return s;
  const entry: JbEntry = { seq: s.nextJb, op, by: a.by, role: a.role,
    on: a.on, recSeqs: [] };
  let next: S = s;
  if (op.kind === "receive") {
    const batch = receivedBatches(s.jbLog, op.reqKey, op.connectorId);
    const index = connectorIndex(op.connectorId);
    const n = arrivalCount(a.on, index, batch);
    for (let i = 0; i < n; i++) {
      const who = applicantOf(index, batch, i);
      entry.recSeqs.push(next.nextRec);
      next = reduceRec(next, { type: "rec", by: a.by, role: a.role,
        on: a.on, op: { kind: "cand-add", reqKey: op.reqKey,
          name: who.name, nationality: "OT", email: who.email,
          phone: who.phone, source: sourceOf(conn), cvFile: "",
          expectation: fils(0n), note: BOARD_WORD.note.en,
          referrerId: null } });
    }
  }
  return { ...next, jbLog: [...s.jbLog, entry], nextJb: s.nextJb + 1 };
}

function undoStep<S extends JbSlice & RecSlice & MovesSlice>(s: S,
  a: JbAction, of: number): S {
  const target = undoable(s.jbLog, of);
  if (target === null) return s;
  let next: S = s;
  if (target.op.kind === "receive") {
    // Taken back only while none of its applicants has moved on.
    if (movedOn(s.moveSteps, target)) return s;
    for (const seq of target.recSeqs) {
      next = reduceRec(next, { type: "rec", by: a.by, role: a.role,
        on: a.on, op: { kind: "undo", of: seq } });
    }
  }
  const entry: JbEntry = { seq: s.nextJb, op: { kind: "undo", of },
    by: a.by, role: a.role, on: a.on, recSeqs: [] };
  return { ...next, jbLog: [...s.jbLog, entry], nextJb: s.nextJb + 1 };
}
