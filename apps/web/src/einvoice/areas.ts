// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "einvoice" as const, rest });

/**
 * The e-invoicing pages. They sit in Reports under "Finance links"
 * beside the ledger's own pages, for HR and the General manager only;
 * the IT manager sees no pay and is outside (`noIt`, and the view's own
 * guard). A finance seat is added in nav/seats.ts, the one shared list.
 * None of them has a count: nothing here waits for a decision.
 */
export const AREAS: readonly Area[] = [
  { id: "einvoice.readiness", section: "reports", group: "finance",
    label: { en: "E-invoicing readiness", ar: "جاهزية الفوترة الإلكترونية" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at(),
    blurb: "How the invoice data stands, and the e-invoicing dates with " +
      "their sources.",
    keywords: "e-invoicing einvoice invoicing readiness dates deadline " +
      "tax registration number trn vat numbering report pdf service " +
      "provider" },
  { id: "einvoice.checks", section: "reports", group: "finance",
    label: { en: "Invoice checks", ar: "فحوص الفواتير" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("checks"),
    blurb: "Every invoice with something to fix, and what to fix.",
    keywords: "invoice checks mandatory fields trn vat lines numbering " +
      "gap duplicate dates fix sales supplier bills" },
  { id: "einvoice.export", section: "reports", group: "finance",
    label: { en: "Invoice export", ar: "تصدير الفواتير" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("export"),
    blurb: "The checked invoices as a generic JSON or XML file with a " +
      "checksum.",
    keywords: "invoice export json xml checksum sha-256 verify file " +
      "structured generic" },
];
