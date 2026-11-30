// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../../nav/types";

export const AREAS: readonly Area[] = [
  { id: "books.recurring", section: "reports", group: "finance",
    label: { en: "Recurring journals", ar: "القيود المتكررة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "books", rest: ["recurring"] },
    blurb: "Journals that repeat each month, quarter or year, and when " +
      "the next one is due.",
    keywords: "recurring repeat journal template monthly quarterly " +
      "yearly rent accrual depreciation books manual sign off" },
];
