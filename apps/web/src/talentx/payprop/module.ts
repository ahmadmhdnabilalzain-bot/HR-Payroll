// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { payPropAudit } from "./audit";
import {
  PAYPROP_INITIAL,
  PAYPROP_TYPES,
  reducePayProp,
  type PayPropAction,
  type PayPropSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends PayPropSlice {}
  interface ActionMap { payprop: PayPropAction }
  interface SectionMap { "talent-payprop": true }
}

/**
 * Performance-linked pay proposals (LEDGER 24dm, PER-024). Off by
 * default (state.talentOn.payprop). From the final ratings of an
 * appraisal cycle to a proposed revision per person, under the
 * company's own rating table and a budget pool, signed off by the
 * General manager and booked by HR as a revision proposal. It writes
 * only its own slice: no pay action is dispatched and no salary moves.
 */
export default defineModule({
  id: "talentx-payprop",
  title: "Pay proposals",
  sections: ["talent-payprop"],
  slices: () => [
    slice<PayPropAction>({ id: "payprop", initial: PAYPROP_INITIAL,
      types: PAYPROP_TYPES, reduce: reducePayProp }),
  ],
  areas: () => [{ group: "payprop", areas: AREAS }],
  audit: () => [audit<PayPropAction>(PAYPROP_TYPES, (a, c) =>
    payPropAudit(a, c))],
});
