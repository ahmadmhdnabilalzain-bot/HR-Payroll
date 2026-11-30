import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as TAX_AREAS } from "./areas";
import { taxAudit } from "./audit";
import { TAX_INITIAL, type TaxSlice } from "./model";
import { reduceTax, TAX_ACTIONS, type TaxAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends TaxSlice {}
  interface ActionMap { taxreturns: TaxAction }
  interface SectionMap { taxreturns: true }
}

const TYPES = Object.fromEntries(TAX_ACTIONS.map((t) => [t, true])) as
  Record<TaxAction["type"], true>;

/**
 * VAT and corporate tax return preparation (finance-b): the engine's
 * computeVat201 and computeCorporateTax over the demo's sales register,
 * supplier bills and ledger, with a preparer, a reviewer and the
 * General manager's sign-off. "Prepared for filing" only: nothing is
 * sent to an authority. No notes or tasks: the sign-off is never part
 * of "Waiting for a decision".
 */
export default defineModule({
  id: "taxreturns",
  title: "Tax returns",
  sections: ["taxreturns"],
  slices: () => [
    slice<TaxAction>({ id: "taxreturns", initial: TAX_INITIAL,
      types: TYPES, reduce: reduceTax }),
  ],
  areas: () => [{ group: "taxreturns", areas: TAX_AREAS }],
  audit: () => [audit<TaxAction>(TYPES, (a, c) => taxAudit(a, c))],
});
