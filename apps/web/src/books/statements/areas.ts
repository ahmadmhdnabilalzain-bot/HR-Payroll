// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../../nav/types";

export const AREAS: readonly Area[] = [
  { id: "books.statements", section: "reports", group: "finance",
    label: { en: "Statements", ar: "القوائم" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "books", rest: ["statements"] },
    blurb: "Trial balance, income statement, balance sheet and cash " +
      "flow, prepared from the ledger.",
    keywords: "statements income statement profit loss balance sheet " +
      "cash flow trial balance comparative account statement supplier " +
      "statement books pdf csv" },
];
