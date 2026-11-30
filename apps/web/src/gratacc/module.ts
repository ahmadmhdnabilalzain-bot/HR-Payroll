// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { gratAccAudit } from "./audit";
import {
  GRATACC_INITIAL,
  reduceGratAcc,
  type GratAccAction,
  type GratAccSlice,
} from "./model";

declare module "../demo/state" {
  interface DemoState extends GratAccSlice {}
  interface ActionMap { gratacc: GratAccAction }
  interface SectionMap { gratacc: true }
}

const TYPES = { "ga-setting": true } as const;

/**
 * Gratuity liability and its accrual (LEDGER 24da rows 24 and 25): the
 * report for a date or a range, and the client's setting that posts
 * the month's accrual to the ledger after each signed-off pay run. The
 * setting is OFF in the untouched demo, so the ledger and the headline
 * figures do not move.
 */
const AREAS: readonly Area[] = [
  { id: "gratacc.report", section: "reports", group: "pay",
    label: { en: "Gratuity liability", ar: "التزام مكافأة نهاية الخدمة" },
    status: "live", archetype: "RP", roles: ["hr", "gm"], noIt: true,
    route: { section: "gratacc" },
    blurb: "What end-of-service gratuity comes to on a date, or how it " +
      "moved over a range.",
    keywords: "gratuity liability end of service provision accrual " +
      "report date range ledger 2210 5210 eosb" },
];

export default defineModule({
  id: "gratacc",
  sections: ["gratacc"],
  slices: () => [
    slice<GratAccAction>({ id: "gratacc", initial: GRATACC_INITIAL,
      types: TYPES, reduce: reduceGratAcc }),
  ],
  areas: () => [{ group: "gratacc", areas: AREAS }],
  audit: () => [audit<GratAccAction>(TYPES, (a, c) => gratAccAudit(a, c))],
});
