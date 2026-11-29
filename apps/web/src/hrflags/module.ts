import { defineModule, slice } from "../kernel/define";
import { AREAS as FLAG_AREAS } from "./areas";
import { flagsAudit } from "./audit";
import { shortfallItem } from "./item";
import { flagNotes, flagTasks } from "./notes";
import {
  FLAGS_INITIAL,
  type FlagsAction,
  type FlagsSlice,
  reduceFlags,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends FlagsSlice {}
  interface ActionMap { hrflags: FlagsAction }
  interface SectionMap { paypolicy: true }
}
declare module "../item/href" {
  interface ItemKindMap { shortfall: true }
}
declare module "../item/types" {
  interface FixMap { shortfall: { kind: "shortfall"; employeeId: string;
    date: string } }
}

/**
 * Red flags and pay settings (24bk): a person with no payment account,
 * an unjustified absence and days below the standard hours, seen by HR
 * beside the name; the pay settings `payroll.noAccountPolicy` and
 * `payroll.cutoffDay`; the employee's note on a short day. It owns the
 * section `#/paypolicy` and the item kind `shortfall`.
 */
export default defineModule({
  id: "hrflags",
  sections: ["paypolicy"],
  itemKinds: ["shortfall"],
  slices: () => [
    slice<FlagsAction>({ id: "hrflags", initial: FLAGS_INITIAL,
      types: { "hrf-paypolicy": true, "hrf-short-reason": true,
        "hrf-short-decide": true },
      reduce: reduceFlags }),
  ],
  areas: () => [{ group: "hrflags", areas: FLAG_AREAS }],
  resolvers: () => ({ shortfall: shortfallItem }),
  audit: () => [flagsAudit()],
  notes: () => [{ id: "hrflags", place: "main",
    provide: (d, s) => flagNotes(d, s) }],
  tasks: () => [{ id: "hrflags", provide: (d, s) => flagTasks(d, s) }],
});
