import { defineModule, slice } from "../kernel/define";
import { AREAS as DAYRULES_AREAS } from "./areas";
import { dayrulesAudit } from "./audit";
import {
  DAYRULES_INITIAL,
  type DayrulesAction,
  type DayrulesSlice,
  reduceDayrules,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DayrulesSlice {}
  interface ActionMap { dayrules: DayrulesAction }
  interface SectionMap { dayrules: true }
}

/**
 * Day and overtime policy (task 20, LEA-014 and LEA-019): the client's
 * own rules for the standard day, half days, an unjustified absent day,
 * overtime windows, premiums, tolerance and grace, saved as versions
 * with neutral starting values; the Days from hours screen and a Try a day
 * calculator. It owns the section `#/dayrules`. No
 * other screen changes; `dayrulesPolicyIfOn(state)` is the port.
 */
export default defineModule({
  id: "dayrules",
  sections: ["dayrules"],
  slices: () => [
    slice<DayrulesAction>({ id: "dayrules", initial: DAYRULES_INITIAL,
      types: { "dyr-policy": true }, reduce: reduceDayrules }),
  ],
  areas: () => [{ group: "dayrules", areas: DAYRULES_AREAS }],
  audit: () => [dayrulesAudit()],
});
