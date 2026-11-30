// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The accountant workspace. It sits in Reports under "Finance links"
 * for HR and the General manager; the finance officer's seat lists it
 * in nav/seats.ts. The IT manager sees no pay and is outside (`noIt`).
 * The accountant's own view is a preview page under the same route.
 */
export const AREAS: readonly Area[] = [
  { id: "accountant.workspace", section: "reports", group: "finance",
    label: { en: "Accountant workspace", ar: "مساحة المحاسب" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "accountant" },
    blurb: "Periods, journals and reports shared with an outside " +
      "accountant for a set time, with comments.",
    keywords: "accountant external outside share workspace comments " +
      "time box revoke extend period journal report read only" },
];
