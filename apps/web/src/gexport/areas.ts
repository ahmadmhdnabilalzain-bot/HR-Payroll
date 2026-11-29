// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The Journal export page. It sits in Reports under "Finance links"
 * with the ledger's own pages, for HR and the General manager only;
 * the IT manager sees no pay and is outside (`noIt`, and the ledger
 * view's own guard). A finance seat is added in nav/seats.ts, the one
 * shared list.
 */
export const AREAS: readonly Area[] = [
  { id: "ledger.export", section: "reports", group: "finance",
    label: { en: "Journal export", ar: "تصدير القيود" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "ledger", rest: ["export"] },
    blurb: "A period's posted journals as a file for the client's own " +
      "accounting system.",
    keywords: "journal export csv excel xlsx accounting system import " +
      "xero quickbooks generic lines summary mapping checksum hash log " +
      "exported" },
];
