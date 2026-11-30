import type { DemoState } from "../demo/state";

/**
 * Who may open the postings and the pool match: HR and the General
 * manager. HR acts (posts, closes, invites); the General manager reads.
 * Every other role is turned away, IT included. The career page is
 * public and is not part of this.
 */
export const maySee = (role: DemoState["role"]): boolean =>
  role === "hr" || role === "gm";

export const mayAct = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  s.role === "hr" && !s.readOnly;
