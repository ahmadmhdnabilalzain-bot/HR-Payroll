import type { DemoState } from "../demo/state";
import { mayChange, maySee } from "./state";

/** What the viewer may do in the group screens. */
export interface GroupAccess {
  /** May open the group screens at all. */
  see: boolean;
  /** HR or the General manager: moves, profile, the switch. */
  office: boolean;
  /** Also the Finance officer and the Accountant: rates, posting. */
  money: boolean;
  /** May open "All entities": the General manager (so the chairman's
   * read-only board) and HR. */
  consolidated: boolean;
}

export function accessOf(s: DemoState): GroupAccess {
  return { see: maySee(s), office: mayChange(s, false),
    money: mayChange(s, true),
    consolidated: s.role === "gm" || s.role === "hr" || s.readOnly };
}
