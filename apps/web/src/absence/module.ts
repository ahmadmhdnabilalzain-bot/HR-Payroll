import { defineModule, slice } from "../kernel/define";
import { AREAS as ABSENCE_AREAS } from "./areas";
import { absenceAudit } from "./audit";
import { absenceItem } from "./item";
import { absenceNotes, absenceTasks } from "./notes";
import {
  ABSENCE_INITIAL,
  type AbsenceAction,
  type AbsenceSlice,
  reduceAbsence,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends AbsenceSlice {}
  interface ActionMap { absence: AbsenceAction }
  interface SectionMap { absence: true }
}
declare module "../item/href" {
  interface ItemKindMap { absence: true }
}
declare module "../item/types" {
  interface FixMap { absence: { kind: "absence"; employeeId: string;
    date: string } }
}

/**
 * Absence (24bb): leave balances per person with the pay band of the
 * next day, proof for leave, unexplained absence for HR, the call
 * button and the pay impact notice. It owns the section `#/absence`
 * and the item kind `absence`; the pay run's lists read its selector.
 */
export default defineModule({
  id: "absence",
  sections: ["absence"],
  itemKinds: ["absence"],
  slices: () => [
    slice<AbsenceAction>({ id: "absence", initial: ABSENCE_INITIAL,
      types: { "absence-record": true, "absence-void": true,
        "absence-justify": true, "absence-proof": true,
        "absence-keep-open": true,
        "absence-policy": true, "absence-settings": true,
        "absence-call": true },
      reduce: reduceAbsence }),
  ],
  areas: () => [{ group: "absence", areas: ABSENCE_AREAS }],
  resolvers: () => ({ absence: absenceItem }),
  audit: () => [absenceAudit()],
  notes: () => [{ id: "absence", place: "main",
    provide: (d, s) => absenceNotes(d, s) }],
  tasks: () => [{ id: "absence",
    provide: (d, s) => absenceTasks(d, s) }],
});
