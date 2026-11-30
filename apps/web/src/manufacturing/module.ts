import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { mfgAudit } from "./audit";
import type { MfgSlice } from "./model";
import { MFG_SEEDED } from "./seed-live";
import { MFG_TYPES, reduceMfg, type MfgAction } from "./state";
import { mfgNotes, mfgTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends MfgSlice {}
  interface ActionMap { mfg: MfgAction }
  interface SectionMap { mfg: true }
}

const TYPES = Object.fromEntries(MFG_TYPES.map((t) => [t, true])) as
  Record<MfgAction["type"], true>;

/**
 * Manufacturing: bills of materials (multi-level, versioned, with
 * alternatives), routings and work centres, production orders with
 * material reservation, issue, receipt, scrap and rework, standard
 * against actual costing posted through the ledger's books hook, a
 * material plan (MRP), capacity load with a simple finite schedule,
 * OEE and a subcontracting step. ON in the master (LEDGER 24dm); a
 * client copy deletes the folder. It requires nothing: finance and
 * stock never import it, and it reaches stock and purchase only
 * through ports.ts, with a fallback for each.
 */
export default defineModule({
  id: "manufacturing",
  title: "Manufacturing",
  sections: ["mfg"],
  slices: () => [
    slice<MfgAction>({ id: "mfg", initial: { mfg: MFG_SEEDED },
      types: TYPES, reduce: reduceMfg }),
  ],
  areas: () => [{ group: "manufacturing", areas: AREAS }],
  audit: () => [audit<MfgAction>(TYPES, (a, c) => mfgAudit(a, c))],
  notes: () => [
    { id: "mfg", place: "main", provide: (d, s) => mfgNotes(d, s) },
  ],
  tasks: () => [
    { id: "mfg", provide: (d, s) => mfgTasks(d, s) },
  ],
});
