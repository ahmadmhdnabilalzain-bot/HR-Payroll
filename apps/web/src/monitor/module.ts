import { personFor } from "../demo/time-off";
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { monAudit } from "./audit";
import { MON_INITIAL, monNotes, viewOf, type MonSlice } from "./model";
import { MON_ACTIONS, reduceMon, type MonAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends MonSlice {}
  interface ActionMap { monitor: MonAction }
  interface SectionMap { monitor: true }
}

const TYPES = Object.fromEntries(MON_ACTIONS.map((t) => [t, true])) as
  Record<MonAction["type"], true>;

/**
 * Error monitoring and uptime (LEDGER 24al, 24cy), demo source only:
 * errors grouped by fingerprint, an uptime status for `/healthz` and
 * `/readyz`, and alert rules whose alerts reach the IT manager's inbox.
 * Reports carry no name, amount or other personal data. Pages
 * `#/monitor`, `/uptime` and `/rules` (IT manager only).
 */
export default defineModule({
  id: "monitor",
  sections: ["monitor"],
  slices: () => [
    slice<MonAction>({ id: "monitor", initial: MON_INITIAL, types: TYPES,
      reduce: reduceMon }),
  ],
  areas: () => [{ group: "monitor", areas: AREAS }],
  audit: () => [audit<MonAction>(TYPES, (a, c) => monAudit(a, c))],
  notes: () => [
    { id: "monitor", place: "main", provide: (d, s) =>
      s.role !== "it" ? [] : monNotes(personFor(d, s.role),
        viewOf(s.monLog, d.payCalendar().asOf).fired) },
  ],
});
