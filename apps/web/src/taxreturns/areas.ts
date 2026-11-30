// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const OFFICE = ["hr", "gm"] as const;
const at = (page: string) => ({ section: "taxreturns" as const,
  rest: [page] });

/**
 * The tax returns sit in Reports under "Finance links", beside the
 * ledger, for HR and the General manager (the Finance officer seat joins
 * through nav/seats.ts). `noIt`: the IT manager sees no money. No count:
 * a return's sign-off is not a decision in the approvals inbox, so
 * "Waiting for a decision" never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "taxreturns.vat", section: "reports", group: "finance",
    label: { en: "VAT return", ar: "إقرار ضريبة القيمة المضافة" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("vat"),
    blurb: "The quarter's VAT return, box by box, prepared for filing.",
    keywords: "vat return 201 boxes output tax input tax payable " +
      "refund quarter prepared for filing portal sign off" },
  { id: "taxreturns.ct", section: "reports", group: "finance",
    label: { en: "Corporate tax workings",
      ar: "حسابات ضريبة الشركات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("ct"),
    blurb: "Accounting profit to taxable income and tax, to date.",
    keywords: "corporate tax return accounting profit adjustments " +
      "taxable income small business relief bands due date" },
];
