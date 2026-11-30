import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { rightsFor } from "../../recruiting/access";
import type { CandView } from "../../recruiting/log";
import type { Slot } from "./model";

/**
 * Who sees and does what. HR edits. The General manager reads. A hiring
 * manager reads the candidates on their own requisitions (the
 * recruiting rule, read only), without nationality, pay expectation or
 * contact details, and files their own scorecard when they are on the
 * panel. IT and the employee have none of it.
 */
export interface AssessRights {
  open: boolean;
  edit: boolean;
  /** Nationality, pay expectation and contact details. */
  private: boolean;
}

export function rightsOf(d: DemoData, s: DemoState, c: CandView,
  slots: readonly Slot[]): AssessRights {
  if (s.role === "hr") return { open: true, edit: true, private: true };
  if (s.role === "gm") return { open: true, edit: false, private: true };
  if (s.role !== "manager") return { open: false, edit: false,
    private: false };
  const me = personFor(d, s.role);
  const onPanel = slots.some((x) => x.candidateId === c.id &&
    x.panelIds.includes(me));
  return { open: rightsFor(d, s, c).open || onPanel, edit: false,
    private: false };
}

export const maySeeAny = (role: DemoState["role"]): boolean =>
  role === "hr" || role === "gm" || role === "manager";

/** May this seat file a scorecard for this slot (before the once rule)? */
export const mayScore = (d: DemoData, s: DemoState, slot: Slot): boolean =>
  s.role === "manager" && slot.panelIds.includes(personFor(d, s.role));
