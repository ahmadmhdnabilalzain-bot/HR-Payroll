import type { DemoState } from "../demo/state";
import { mayChange, maySee, scopeOf } from "./state";

/** What the viewer may do in the group screens. */
export interface GroupAccess {
  /** May open the group screens at all. */
  see: boolean;
  /** The one entity this seat is limited to, or null for the group. */
  scope: string | null;
  /** HR or the General manager: moves, profile, the switch. */
  office: boolean;
  /** Also the Finance officer and the Accountant: rates, posting. */
  money: boolean;
  /** May open "All entities": the General manager (so the chairman's
   * read-only board) and HR. */
  consolidated: boolean;
}

export function accessOf(s: DemoState): GroupAccess {
  const scope = scopeOf(s);
  return { see: maySee(s), scope, office: mayChange(s, false),
    money: mayChange(s, true),
    // A limited seat never gets the consolidated view.
    consolidated: (s.role === "gm" || s.role === "hr" || s.readOnly) &&
      scope === null };
}
