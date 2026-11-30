import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { stateOf } from "./model";
import { liveDoc, type SettleDoc } from "./state";

/**
 * Who may open the leaver's own settlement page (`#/exitdoc`), in one
 * pure function so the page, the navigation count, the To-do and the
 * tests all agree. A person sees THEIR document and no one else's: the
 * page takes no id, and the document is looked up from the signed-in
 * person. The IT manager sees no pay and the chairman's read-only
 * board is not a person on the payroll, so both get nothing.
 */
export type Viewer = Pick<DemoState, "role" | "meId" | "readOnly" |
  "settleDocs">;

/** The signed-in person's own live document, or null. */
export function ownDoc(d: DemoData, s: Viewer): SettleDoc | null {
  if (s.readOnly || s.role === "it") return null;
  return liveDoc(s, meOf(d, s));
}

/** True when the signed-in person has a document waiting for them to
 * sign (not yet signed, not refused). */
export function waitingForMe(d: DemoData, s: Viewer): boolean {
  return stateOf(ownDoc(d, s)) === "waiting";
}
