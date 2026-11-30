// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../../nav/types";

/** The invoice file import: Reports, Finance links. HR and the General
 * manager (finance seats by grant); the IT manager is kept out. */
export const AREAS: readonly Area[] = [
  { id: "books.import", section: "reports", group: "finance",
    label: { en: "Invoice file import", ar: "استيراد ملف فاتورة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "books", rest: ["import"] },
    blurb: "Read a structured supplier invoice file into a draft bill.",
    keywords: "e-invoice einvoice invoice import xml structured file " +
      "supplier bill draft read upload paste ubl" },
];
