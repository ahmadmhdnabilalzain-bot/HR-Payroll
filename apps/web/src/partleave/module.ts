import { defineModule, slice } from "../kernel/define";
import { AREAS as PART_AREAS } from "./areas";
import { partleaveAudit } from "./audit";
import {
  PARTLEAVE_INITIAL,
  type PartAction,
  type PartSlice,
  reducePartleave,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PartSlice {}
  interface ActionMap { partleave: PartAction }
  interface SectionMap { partleave: true }
}

/**
 * Part-day leave (LEA-020): the first half, the second half or some
 * hours of one day. Raised by the person, signed off by the manager,
 * booked by HR. On in the sample company; it never edits the real leave balance
 * (`partleaveDaysTaken` in model.ts is the port for later wiring). It
 * owns the section `#/partleave`.
 */
export default defineModule({
  id: "partleave",
  sections: ["partleave"],
  slices: () => [
    slice<PartAction>({ id: "partleave", initial: PARTLEAVE_INITIAL,
      types: { "pl-settings": true, "pl-raise": true, "pl-signoff": true,
        "pl-book": true, "pl-decline": true, "pl-withdraw": true },
      reduce: reducePartleave }),
  ],
  areas: () => [{ group: "partleave", areas: PART_AREAS }],
  audit: () => [partleaveAudit()],
});
