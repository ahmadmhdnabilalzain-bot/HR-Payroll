import { defineModule, slice } from "../kernel/define";
import { AREAS as CAL_AREAS } from "./areas";
import { calsyncAudit } from "./audit";
import {
  CALSYNC_INITIAL,
  type CalsyncAction,
  type CalsyncSlice,
  reduceCalsync,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends CalsyncSlice {}
  interface ActionMap { calsync: CalsyncAction }
  interface SectionMap { calsync: true }
}

/**
 * Two-way calendar sync (LEA-021), live, with nothing connected until HR
 * connects it. Leave goes out as
 * Out of office busy time and busy time comes in, through the labelled
 * Demo calendar only. Google and Outlook are listed as not connected.
 * It owns the section `#/calsync`.
 */
export default defineModule({
  id: "calsync",
  sections: ["calsync"],
  slices: () => [
    slice<CalsyncAction>({ id: "calsync",
      initial: { calsync: CALSYNC_INITIAL },
      types: { "cal-settings": true, "cal-connect": true,
        "cal-disconnect": true, "cal-sync": true,
        "cal-demo-change": true },
      reduce: (s, a) => reduceCalsync(s, a) }),
  ],
  areas: () => [{ group: "calsync", areas: CAL_AREAS }],
  audit: () => [calsyncAudit()],
});
