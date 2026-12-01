import { fils } from "@payroll/engine";
import { hireplusOn } from "../hireplus/mirror";
import { reduceRec, type RecAction } from "../demo/recruiting-state";
import type { DemoState, Role } from "../demo/state";
import { interestsOf, liveEntries, settingNow } from "./log";
import { isWholeDays } from "./window";

/**
 * The internal job board: one append-only log in one slice. An
 * "interest" creates a candidate on the position's pipeline (the
 * recruiting reducer's cand-add, source "Internal"); a setting change
 * and its undo are log lines too. Views are folded from the log in
 * `log.ts`. The reducer refuses a step the role may not take, so the
 * store never holds one (no state change, no audit line).
 */
export type InternalSetting = "windowDays" | "tellManager";

export const NOTE_MAX = 300;
/** The candidate's source word on the recruiting pipeline. */
export const SOURCE = "Internal";

export type InternalOp =
  | { kind: "interest"; reqKey: string; employeeId: string; name: string;
    email: string; note: string; candId: string; notice: boolean }
  | { kind: "setting"; key: InternalSetting; value: number; before: number }
  | { kind: "undo"; of: number };

/** What a screen asks for; the reducer fills in the rest. */
export type InternalRequest =
  | { kind: "interest"; reqKey: string; employeeId: string; name: string;
    email: string; note: string }
  | { kind: "setting"; key: InternalSetting; value: number }
  | { kind: "undo"; of: number };

export interface InternalEntry {
  seq: number;
  op: InternalOp;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export interface InternalSlice {
  internalLog: InternalEntry[];
  nextInternal: number;
}

export type InternalAction = { type: "internaljobs";
  request: InternalRequest; by: string; role: Role; on: string };

export const INTERNAL_INITIAL: InternalSlice = {
  internalLog: [], nextInternal: 1,
};

type Interest = Extract<InternalRequest, { kind: "interest" }>;
type Setting = Extract<InternalRequest, { kind: "setting" }>;
type Undo = Extract<InternalRequest, { kind: "undo" }>;

/** A value a setting may take. */
export function validValue(key: InternalSetting, value: number): boolean {
  return key === "windowDays" ? isWholeDays(value) : value === 0 ||
    value === 1;
}

function append(s: DemoState, op: InternalOp, a: InternalAction): DemoState {
  const entry: InternalEntry = { seq: s.nextInternal, op, by: a.by,
    role: a.role, on: a.on };
  return { ...s, internalLog: [...s.internalLog, entry],
    nextInternal: s.nextInternal + 1 };
}

/** Only an employee may express interest; once per position. The
 * candidate gets the name and work email and nothing else of the record
 * (no nationality, pay, phone or family data). */
function interest(s: DemoState, a: InternalAction, r: Interest): DemoState {
  if (a.role !== "employee" || r.note.length > NOTE_MAX) return s;
  if (interestsOf(s).some((e) => e.reqKey === r.reqKey &&
    e.employeeId === r.employeeId)) return s;
  const candId = `rcand-${s.nextRec}`;
  const add: RecAction = { type: "rec", by: a.by, role: a.role, on: a.on,
    op: { kind: "cand-add", reqKey: r.reqKey, name: r.name,
      nationality: "OT", email: r.email, phone: "", source: SOURCE,
      cvFile: "", expectation: fils(0n), note: r.note, referrerId: null } };
  const next = reduceRec(s, add);
  const notice = settingNow(s, "tellManager") === 1;
  return append(next, { kind: "interest", reqKey: r.reqKey,
    employeeId: r.employeeId, name: r.name, email: r.email, note: r.note,
    candId, notice }, a);
}

/** HR only, a change of one value; a no-op when it is already so. */
function setting(s: DemoState, a: InternalAction, r: Setting): DemoState {
  if (a.role !== "hr" || !validValue(r.key, r.value)) return s;
  const before = settingNow(s, r.key);
  if (before === r.value) return s;
  return append(s, { kind: "setting", key: r.key, value: r.value, before },
    a);
}

/** HR only, and only the latest live change of its setting. */
function undo(s: DemoState, a: InternalAction, r: Undo): DemoState {
  if (a.role !== "hr") return s;
  const e = s.internalLog.find((x) => x.seq === r.of);
  if (e === undefined || e.op.kind !== "setting") return s;
  const key = e.op.key;
  const latest = liveEntries(s).filter((x) => x.op.kind === "setting" &&
    x.op.key === key).at(-1);
  if (latest?.seq !== e.seq) return s;
  return append(s, { kind: "undo", of: e.seq }, a);
}

export function reduceInternal(s: DemoState, a: InternalAction): DemoState {
  if (!hireplusOn("internal")) return s;
  if (s.readOnly) return s;
  const r = a.request;
  switch (r.kind) {
    case "interest": return interest(s, a, r);
    case "setting": return setting(s, a, r);
    case "undo": return undo(s, a, r);
  }
}
