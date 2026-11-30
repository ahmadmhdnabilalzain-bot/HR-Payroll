import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { billingAudit } from "./audit";
import {
  BILLING_INITIAL,
  BILLING_TYPES,
  type BillingAction,
  type BillingSlice,
  reduceBilling,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BillingSlice {}
  interface ActionMap { billing: BillingAction }
  interface SectionMap { billing: true }
}

/**
 * Project billing: fictional client projects with billing rates,
 * hours logged to them, the billable hours of a month (signed-off only,
 * or all), and draft invoice records for finance (`handoff.ts`). It owns
 * the section `#/billing`. Handing a record to finance only marks it:
 * nothing is posted, no invoice is raised, no ledger is touched.
 */
export default defineModule({
  id: "billing",
  title: "Project billing",
  sections: ["billing"],
  slices: () => [
    slice<BillingAction>({ id: "billing", initial: BILLING_INITIAL,
      types: BILLING_TYPES, reduce: reduceBilling }),
  ],
  areas: () => [{ group: "billing", areas: AREAS }],
  audit: () => [audit<BillingAction>(BILLING_TYPES, (a, c) =>
    billingAudit(a, c))],
});
