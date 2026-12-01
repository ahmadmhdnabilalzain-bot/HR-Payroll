import type { DirDraft, DirEvent } from "@payroll/engine";
import { DIR_INITIAL, type DirSlice } from "./model";
import { whyNot } from "./rules";

/**
 * The reducer for the run log. It is only ever added to: a refused
 * step returns the state as it was, so no audit line is written for
 * it. The seq is taken from the log's own counter, and no clock is read
 * here: the screen fills in who, the role and the demo time.
 */
/** `on` is the feature switch as the screen reads it, passed in with the
 * step: the reducer never reads it from the log. */
export type DirAction = { type: "dir-log"; event: DirDraft; on: boolean };

export const DIR_ACTIONS = ["dir-log"] as const;

export { DIR_INITIAL };

export function reduceDir<S extends DirSlice>(s: S, a: DirAction): S {
  const e = a.event;
  if (whyNot(s.dirLog, e, a.on) !== null) return s;
  const line = { ...e, seq: s.nextDir } as DirEvent;
  return { ...s, dirLog: [...s.dirLog, line], nextDir: s.nextDir + 1 };
}
