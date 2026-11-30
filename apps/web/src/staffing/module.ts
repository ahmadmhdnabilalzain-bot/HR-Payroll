import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { staffingAudit } from "./audit";
import {
  reduceStaffing,
  STAFFING_INITIAL,
  type StaffingAction,
  type StaffingSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends StaffingSlice {}
  interface ActionMap { staffing: StaffingAction }
  interface SectionMap { staffing: true }
}

/**
 * Staffing minimums (LEA-015): the number of people who must be at work
 * in a department (or one role of it), checked against the roster and
 * booked leave by the engine's `staffingCheck`, the function the server
 * route also calls. Live, with no minimum set until HR sets one. It owns
 * the section `#/staffing`; `staffingBreachFor` (./calc) is the port the leave
 * request sheet can call to warn.
 */
export default defineModule({
  id: "staffing",
  sections: ["staffing"],
  slices: () => [
    slice<StaffingAction>({ id: "staffing", initial: STAFFING_INITIAL,
      types: { "stf-save": true }, reduce: reduceStaffing }),
  ],
  areas: () => [{ group: "staffing", areas: AREAS }],
  audit: () => [staffingAudit()],
});
