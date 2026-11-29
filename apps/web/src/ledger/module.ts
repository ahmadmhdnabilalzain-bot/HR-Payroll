import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as LEDGER_AREAS } from "./areas";
import { ledgerAudit } from "./audit";
import { ledgerNotes, ledgerTasks } from "./notes";
import {
  LEDGER_INITIAL,
  reduceLedger,
  type LedgerAction,
  type LedgerSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends LedgerSlice {}
  interface ActionMap { ledger: LedgerAction }
  interface SectionMap { ledger: true }
}

/**
 * The finance ledger of the demo (LEDGER 24aw): chart of accounts,
 * journals, the posting matrix, periods and the trial balance, all
 * worked out from the demo's own events and this module's append-only
 * log (state.ts, derive.ts). One folder; no shared list is edited.
 */
export default defineModule({
  id: "ledger",
  sections: ["ledger"],
  slices: () => [
    slice<LedgerAction>({ id: "ledger", initial: LEDGER_INITIAL,
      types: { "ledger-log": true },
      reduce: reduceLedger }),
  ],
  areas: () => [{ group: "ledger", areas: LEDGER_AREAS }],
  audit: () => [
    audit<LedgerAction>({ "ledger-log": true }, (a, c) =>
      ledgerAudit(a, c.s, c.make, c.who)),
  ],
  notes: () => [
    { id: "ledger", place: "main", provide: (d, s) => ledgerNotes(d, s) },
  ],
  tasks: () => [
    { id: "ledger", provide: (d, s) => ledgerTasks(d, s) },
  ],
});
