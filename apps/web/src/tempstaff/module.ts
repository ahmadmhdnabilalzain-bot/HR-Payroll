import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { tempAudit } from "./audit";
import { tempNotes, tempTasks } from "./feeds";
import { sheetItem } from "./item";
import {
  reduceTemp,
  TEMP_INITIAL,
  type TempAction,
  type TempSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends TempSlice {}
  interface ActionMap { tempstaff: TempAction }
  interface SectionMap { tempstaff: true }
}
declare module "../item/href" {
  interface ItemKindMap { tempsheet: true }
}
declare module "../item/types" {
  interface FixMap { tempsheet: { kind: "tempsheet"; id: string } }
}

/**
 * Temp-worker staffing (ATT-026; LEDGER 24da row 39, 24db, 24k):
 * licensed agencies only, after the client's own licence check. The
 * app only RECORDS the licence number and the day the client checked
 * it. Agencies, temps (not employees: never payroll or headcount), a
 * week schedule, timesheets signed off or declined by HR or the General
 * manager, and an invoice check per agency and period with a plain
 * "ready for payables" record. It owns the section `#/tempstaff` and
 * the item kind `tempsheet`, and posts nothing to the ledger.
 */
export default defineModule({
  id: "tempstaff",
  title: "Temp staffing",
  sections: ["tempstaff"],
  itemKinds: ["tempsheet"],
  slices: () => [
    slice<TempAction>({ id: "tempstaff", initial: TEMP_INITIAL,
      types: { "tmp-agency-add": true, "tmp-agency-check": true,
        "tmp-agency-status": true, "tmp-worker-add": true,
        "tmp-worker-rate": true, "tmp-worker-active": true,
        "tmp-place": true, "tmp-unplace": true, "tmp-copy-week": true,
        "tmp-sheet-enter": true, "tmp-sheet-sign": true,
        "tmp-sheet-decline": true, "tmp-sheet-reopen": true,
        "tmp-invoice-total": true, "tmp-invoice-handoff": true,
        "tmp-invoice-take-back": true },
      reduce: reduceTemp }),
  ],
  areas: () => [{ group: "tempstaff", areas: AREAS }],
  resolvers: () => ({ tempsheet: sheetItem }),
  audit: () => [tempAudit()],
  notes: () => [{ id: "tempstaff", place: "main",
    provide: (d, s) => tempNotes(d, s) }],
  tasks: () => [{ id: "tempstaff",
    provide: (d, s) => tempTasks(d, s) }],
});
