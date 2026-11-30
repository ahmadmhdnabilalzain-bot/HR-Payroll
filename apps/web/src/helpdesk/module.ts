import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { deskAudit } from "./audit";
import { TASK_EFFECT } from "./effects";
import { DESK_INITIAL, type DeskSlice } from "./model";
import { DESK_TYPES, reduceDesk, type DeskAction } from "./state";
import { deskNotes, deskTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends DeskSlice {}
  interface ActionMap { helpdesk: DeskAction }
  interface SectionMap { helpdesk: true }
}

const TYPES = Object.fromEntries(DESK_TYPES.map((t) => [t, true])) as
  Record<DeskAction["type"], true>;

/**
 * Customer service and helpdesk: tickets from e-mail in, a web form and
 * manual entry, queues and assignment, priorities and SLA clocks with
 * warnings and escalation, canned replies, internal notes against
 * customer replies, help articles suggested on a new ticket,
 * satisfaction after closing, hand-off to a task or a site visit, and
 * reports. The same engine serves staff requests (IT and HR). ON in the
 * master (LEDGER 24dm); a client copy deletes the folder. It requires
 * nothing; CRM customers and a field service are reached through
 * ports.ts only, and finance never imports it.
 */
export default defineModule({
  id: "helpdesk",
  title: "Customer service and helpdesk",
  sections: ["helpdesk"],
  slices: () => [
    slice<DeskAction>({ id: "helpdesk", initial: { helpdesk: DESK_INITIAL },
      types: TYPES, reduce: reduceDesk }),
  ],
  areas: () => [{ group: "helpdesk", areas: AREAS }],
  audit: () => [audit<DeskAction>(TYPES, (a, c) => deskAudit(a, c))],
  notes: () => [
    { id: "helpdesk", place: "main", provide: (d, s) => deskNotes(d, s) },
  ],
  tasks: () => [
    { id: "helpdesk", provide: (d, s) => deskTasks(d, s) },
  ],
  effects: () => [TASK_EFFECT],
});
