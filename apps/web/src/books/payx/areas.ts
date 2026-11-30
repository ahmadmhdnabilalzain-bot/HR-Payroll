// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../../nav/types";

/** The supplier extras' page, under Reports in Finance: foreign-currency
 * bills, credit notes and payment files. The books module's sector flag
 * hides it where the module is off. */
export const AREAS: readonly Area[] = [
  { id: "books.payables", section: "reports", group: "finance",
    label: { en: "Supplier extras", ar: "ملحقات الموردين" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "books", rest: ["payables"] },
    blurb: "Foreign-currency supplier bills, credit notes against bills " +
      "and payment files for a signed-off batch.",
    keywords: "supplier payables foreign currency usd eur gbp exchange " +
      "rate difference credit note debit note payment file bank layout " +
      "batch owed ملحقات الموردين عملة أجنبية إشعار دائن ملف دفع" },
];
