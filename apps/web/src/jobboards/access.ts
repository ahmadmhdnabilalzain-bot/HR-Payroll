import type { DemoState } from "../demo/state";

/**
 * Who may open the job-board screens: HR and the General manager. HR
 * acts (publish, update, close, receive, cost, undo); the General
 * manager reads. Every other role is turned away, IT included.
 */
export const maySee = (role: DemoState["role"]): boolean =>
  role === "hr" || role === "gm";

/** HR acts, unless the seat is the chairman's read-only board. */
export const mayAct = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  s.role === "hr" && !s.readOnly;
