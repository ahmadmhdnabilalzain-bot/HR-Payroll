import { audit, defineModule, slice } from "../kernel/define";
import { setOppPort } from "../kernel/opp-port";
import { AREAS } from "./areas";
import { crmAudit } from "./audit";
import { oppPortOfPipeline } from "./opp-port";
import { CRM_INITIAL, type CrmSlice } from "./model";
import { CRM_TYPES, reduceCrm, type CrmAction } from "./state";
import { crmNotes, crmTasks } from "./work";
import { CRM_SEAT_HOLDERS } from "./seats";

declare module "../demo/state" {
  interface DemoState extends CrmSlice {}
  interface ActionMap { crm: CrmAction }
  interface SectionMap { crm: true }
}

const TYPES = Object.fromEntries(CRM_TYPES.map((t) => [t, true])) as
  Record<CrmAction["type"], true>;

/**
 * CRM and sales: leads, companies, contacts, opportunities in a
 * pipeline, activities, quotations with a sign-off route, renewals and
 * follow-ups, shaped by a template (industry is data). ON in the master
 * (LEDGER 24dm); a client copy deletes the folder. It requires nothing,
 * and finance never imports it: a quotation reaches sales and stock
 * only through ports.ts.
 */
export default defineModule({
  id: "crm",
  title: "CRM and sales",
  sections: ["crm"],
  slices: () => [
    slice<CrmAction>({ id: "crm", initial: { crm: CRM_INITIAL },
      types: TYPES, reduce: reduceCrm }),
  ],
  // The pipeline's port for the other modules: it reads and writes the
  // state the caller has in scope, so it needs no store here.
  install: () => setOppPort(oppPortOfPipeline),
  areas: () => [{ group: "crm", areas: AREAS }],
  seats: () => CRM_SEAT_HOLDERS,
  audit: () => [audit<CrmAction>(TYPES, (a, c) => crmAudit(a, c))],
  notes: () => [
    { id: "crm", place: "main", provide: (d, s) => crmNotes(d, s) },
  ],
  tasks: () => [
    { id: "crm", provide: (d, s) => crmTasks(d, s) },
  ],
});
