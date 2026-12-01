import { defineModule, slice } from "../kernel/define";
import { AREAS as MILEAGE_AREAS } from "./areas";
import { mileageAudit } from "./audit";
import {
  MILEAGE_INITIAL,
  type MileageAction,
  type MileageSlice,
  reduceMileage,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends MileageSlice {}
  interface ActionMap { mileage: MileageAction }
  interface SectionMap { mileage: true }
}

/**
 * Mileage claims from distance (B6-4): a company switch (OFF by
 * default), a rate per kilometre kept in versions, and a claim form that
 * takes the distance from the demo connector. It owns the section
 * `#/mileage` (the Setup page).
 */
export default defineModule({
  id: "mileage",
  sections: ["mileage"],
  slices: () => [
    slice<MileageAction>({ id: "mileage",
      initial: MILEAGE_INITIAL,
      types: { "mileage-save": true, "mileage-claim": true },
      reduce: reduceMileage }),
  ],
  areas: () => [{ group: "mileage", areas: MILEAGE_AREAS }],
  audit: () => [mileageAudit()],
});
