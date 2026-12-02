// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { meOf } from "../payrun/flow/view";
import type { Area, NavCtx } from "../nav/types";
import { waitingCredits, waitingFor } from "./work";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "sales" as const, rest });

/** What waits for this person's sign-off: their own number, never a
 * decision in the approvals inbox. */
const waiting = (c: NavCtx): number | null => {
  const me = meOf(c.data, c.state);
  const n = waitingFor(c.state, me).length +
    waitingCredits(c.state, me).length;
  return n === 0 ? null : n;
};

/**
 * Sales invoicing, in Reports under "Finance links": customers, quotes,
 * sales invoices, receipts with the account statement check, and the
 * aged receivables. HR and the General manager open them (one prepares,
 * the other signs off); a finance seat joins through nav/seats.ts. The
 * IT manager is turned away at the route (no pay, no amounts).
 */
export const AREAS: readonly Area[] = [
  { id: "sales.customers", section: "reports", group: "finance",
    label: { en: "Customers", ar: "العملاء" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at("customers"),
    blurb: "Who the company sells to, their terms and statements.",
    keywords: "customer customers client clients trn payment terms " +
      "contact statement sales receivables" },
  { id: "sales.quotes", section: "reports", group: "finance",
    label: { en: "Quotes", ar: "عروض الأسعار" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at("quotes"),
    blurb: "Quotes sent, accepted or declined, and turned into invoices.",
    keywords: "quote quotes quotation estimate proposal sent accepted " +
      "declined convert invoice sales" },
  { id: "sales.invoices", section: "reports", group: "finance",
    label: { en: "Sales invoices", ar: "فواتير المبيعات" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at("invoices"),
    count: waiting,
    blurb: "Draft, sign off and issue invoices; void with a credit note.",
    keywords: "sales invoice invoices issue sign off number credit note " +
      "void vat output receivable billing" },
  { id: "sales.receipts", section: "reports", group: "finance",
    label: { en: "Customer receipts", ar: "مقبوضات العملاء" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("receipts"),
    blurb: "Money received against invoices, checked on the statement.",
    keywords: "receipt receipts received payment customer paid part paid " +
      "account statement check matched" },
  { id: "sales.aging", section: "reports", group: "finance",
    label: { en: "Aged receivables", ar: "أعمار الذمم المدينة" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("aging"),
    blurb: "What customers owe, by how long it is past due.",
    keywords: "aged receivables aging ageing overdue past due debtors " +
      "customers owe 1310 report" },
];
