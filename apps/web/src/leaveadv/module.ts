// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { meOf } from "../payrun/flow/view";
import { leaveAdvAudit } from "./audit";
import { LEAVEADV_INITIAL, type LeaveAdvSlice } from "./model";
import {
  LEAVEADV_ACTIONS,
  reduceLeaveAdv,
  type LeaveAdvAction,
} from "./state";
import { leaveAdvNotes, leaveAdvTasks, waitingFor } from "./work";

declare module "../demo/state" {
  interface DemoState extends LeaveAdvSlice {}
  interface ActionMap { leaveadv: LeaveAdvAction }
  interface SectionMap { leaveadv: true }
}

const TYPES = Object.fromEntries(LEAVEADV_ACTIONS.map((t) => [t, true])) as
  Record<LeaveAdvAction["type"], true>;

/**
 * Leave salary in advance (LEDGER 24cf): an employee asks, before a
 * planned vacation, for an advance of salary. The client's chain signs
 * it off within the client's own limits; once signed off the pay run
 * recovers it (payfx), and any payment of it is "Not a payroll"
 * (24ba). The count is what waits for this person; it is not a
 * decision in the approvals inbox, so "Waiting for a decision" never
 * moves.
 */
const AREAS: readonly Area[] = [
  { id: "me.leave-advance", section: "me", group: "mine",
    label: { en: "Leave salary in advance", ar: "الراتب مقدماً قبل الإجازة" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee"], route: { section: "leaveadv" },
    keywords: "leave salary advance vacation holiday salary in advance " +
      "before leave request advance ask" },
  { id: "leaveadv.list", section: "pay", group: "changes",
    label: { en: "Leave salary advances", ar: "الراتب مقدماً قبل الإجازة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "leaveadv" },
    count: (c) => {
      const n = waitingFor(c.state, meOf(c.data, c.state)).length;
      return n === 0 ? null : n;
    },
    keywords: "leave salary advance vacation limits chain recovery not a " +
      "payroll instalments sign off" },
];

export default defineModule({
  id: "leaveadv",
  sections: ["leaveadv"],
  slices: () => [
    slice<LeaveAdvAction>({ id: "leaveadv", initial: LEAVEADV_INITIAL,
      types: TYPES, reduce: reduceLeaveAdv }),
  ],
  areas: () => [{ group: "leaveadv", areas: AREAS }],
  audit: () => [audit<LeaveAdvAction>(TYPES, (a, c) =>
    leaveAdvAudit(a, c))],
  notes: () => [
    { id: "leaveadv", place: "main", provide: (d, s) =>
      leaveAdvNotes(d, s) },
  ],
  tasks: () => [
    { id: "leaveadv", provide: (d, s) => leaveAdvTasks(d, s) },
  ],
});
