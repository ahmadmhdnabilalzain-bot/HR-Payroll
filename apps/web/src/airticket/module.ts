import { defineModule, slice } from "../kernel/define";
import { AREAS as AT_AREAS } from "./areas";
import { airticketAudit } from "./audit";
import {
  AIRTICKET_INITIAL,
  type AirticketAction,
  type AirticketSlice,
  reduceAirticket,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends AirticketSlice {}
  interface ActionMap { airticket: AirticketAction }
  interface SectionMap { airticket: true }
}

/**
 * Air ticket entitlement, allowance and claims (EXP-017). Off by
 * default: live, neutral demo policy until HR saves a version. Owns the
 * section `#/airticket`. The allowance is a contract or client-policy
 * term; the product computes no legal entitlement.
 */
export default defineModule({
  id: "airticket",
  sections: ["airticket"],
  slices: () => [
    slice<AirticketAction>({ id: "airticket", initial: AIRTICKET_INITIAL,
      types: { "at-settings": true, "at-entitle": true, "at-claim": true,
        "at-claim-sign": true, "at-claim-decline": true,
        "at-claim-book": true, "at-link": true },
      reduce: reduceAirticket }),
  ],
  areas: () => [{ group: "airticket", areas: AT_AREAS }],
  audit: () => [airticketAudit()],
});
