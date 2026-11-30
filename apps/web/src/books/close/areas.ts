// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../../nav/types";

/** The close's page: months and their checklists. HR and the General
 * manager; the IT manager is outside (no pay figures). */
export const AREAS: readonly Area[] = [
  { id: "books.close", section: "reports", group: "finance",
    label: { en: "Month-end close", ar: "إقفال نهاية الشهر" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "books", rest: ["close"] },
    blurb: "The checklist to close a month, who ticked each step, " +
      "and the balances that carry to the next month.",
    keywords: "close month end checklist soft close reopen period " +
      "opening balance carry retained earnings sign off second person" },
];
