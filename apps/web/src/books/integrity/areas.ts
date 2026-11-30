// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../../nav/types";

/** The integrity check's page, under Reports in Finance. The books
 * module's sector flag hides it where the module is off. */
export const AREAS: readonly Area[] = [
  { id: "books.integrity", section: "reports", group: "finance",
    label: { en: "Books integrity", ar: "سلامة الدفاتر" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "books", rest: ["integrity"] },
    blurb: "Checks the books against themselves: balance, numbering, " +
      "accounts, reversals and closed months.",
    keywords: "integrity check books ledger gap duplicate unbalanced " +
      "orphan reversal period lock trial balance schedule audit " +
      "سلامة الدفاتر فحص" },
];
