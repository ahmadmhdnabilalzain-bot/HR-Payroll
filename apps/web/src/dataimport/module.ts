import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { importAudit } from "./audit";
import { importNotes, importTasks } from "./notes";
import { DI_INITIAL, reduceImport, type DataImportAction,
  type DataImportSlice } from "./state";

declare module "../demo/state" {
  interface DemoState extends DataImportSlice {}
  interface ActionMap { dataimport: DataImportAction }
  interface SectionMap { dimport: true }
}

/**
 * Data import (PEO-024): a people file and an opening balances file from
 * a previous payroll, read in the browser, tried as a dry run, committed
 * as a numbered batch that lives in an overlay (never in the demo data)
 * and rolled back as a whole with a reason. It owns the section
 * `#/dimport`. No item kind and no fix kind.
 */
export default defineModule({
  id: "dataimport",
  title: "Data import",
  sections: ["dimport"],
  slices: () => [
    slice<DataImportAction>({ id: "dataimport", initial: DI_INITIAL,
      types: { "di-dryrun": true, "di-commit": true, "di-rollback": true,
        "di-rollback-sign": true, "di-rollback-cancel": true,
        "di-settings": true },
      reduce: reduceImport }),
  ],
  areas: () => [{ group: "dataimport", areas: AREAS }],
  audit: () => [importAudit()],
  notes: () => [{ id: "dataimport", place: "main",
    provide: (d, s) => importNotes(d, s) }],
  tasks: () => [{ id: "dataimport",
    provide: (d, s) => importTasks(d, s) }],
});
