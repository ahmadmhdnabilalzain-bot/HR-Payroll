import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as OTHER_AREAS } from "./areas";
import { otherAudit } from "./audit";
import { OTHER_INITIAL, type OtherSlice } from "./model";
import { OTHER_ACTIONS, reduceOther, type OtherAction } from "./state";
import { otherNotes, otherTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends OtherSlice {}
  interface ActionMap { otherpay: OtherAction }
  interface SectionMap { otherpay: true }
}

const TYPES = Object.fromEntries(OTHER_ACTIONS.map((t) => [t, true])) as
  Record<OtherAction["type"], true>;

/**
 * Other payments (LEDGER 24ba, 24bf): a bonus, a commission, a
 * reimbursement or a rectification, paid outside the month's payroll.
 * "Not a payroll" on every screen and export; its own chain, its own
 * payment record, its own journals (events.ts, read by the ledger).
 */
export default defineModule({
  id: "otherpay",
  title: "Other payments",
  sections: ["otherpay"],
  slices: () => [
    slice<OtherAction>({ id: "otherpay", initial: OTHER_INITIAL,
      types: TYPES, reduce: reduceOther }),
  ],
  areas: () => [{ group: "otherpay", areas: OTHER_AREAS }],
  audit: () => [audit<OtherAction>(TYPES, (a, c) => otherAudit(a, c))],
  notes: () => [
    { id: "otherpay", place: "main", provide: (d, s) => otherNotes(d, s) },
  ],
  tasks: () => [
    { id: "otherpay", provide: (d, s) => otherTasks(d, s) },
  ],
});
