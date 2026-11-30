// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { payHistAudit } from "./audit";
import { PAY_HIST_INITIAL, type PayHistSlice } from "./model";
import {
  PAY_HIST_ACTIONS,
  reducePayHist,
  type PayHistAction,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PayHistSlice {}
  interface ActionMap { payhist: PayHistAction }
  interface SectionMap { payhist: true }
}

const TYPES = Object.fromEntries(PAY_HIST_ACTIONS.map((t) =>
  [t, true])) as Record<PayHistAction["type"], true>;

/** In the "Imports and history" group, beside bulk settlements, so no
 * existing page's tabs change. No count. */
const AREAS: readonly Area[] = [
  { id: "pay.salary-history", section: "pay", group: "imports",
    label: { en: "Salary history import", ar: "استيراد سجل الرواتب" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "payhist", rest: [] },
    keywords: "salary history import past revisions basic csv file " +
      "previous pay changes" },
  { id: "pay.bank-records", section: "pay", group: "imports",
    label: { en: "Bank records and SWIFT codes",
      ar: "السجلات البنكية ورموز سويفت" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "payhist", rest: ["banks"] },
    keywords: "swift bic code bank record iban account bank details" },
];

/**
 * Past salary revisions imported from a file, and the SWIFT code on
 * each bank record (LEDGER 24da row 37).
 */
export default defineModule({
  id: "payhist",
  title: "Salary history and bank records",
  sections: ["payhist"],
  slices: () => [
    slice<PayHistAction>({ id: "payhist", initial: PAY_HIST_INITIAL,
      types: TYPES, reduce: reducePayHist }),
  ],
  areas: () => [{ group: "payhist", areas: AREAS }],
  audit: () => [audit<PayHistAction>(TYPES, (a, c) => payHistAudit(a, c))],
});
