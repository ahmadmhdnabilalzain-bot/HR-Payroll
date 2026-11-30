// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** Setup: Calendar sync (HR and the General manager); Me: My calendar
 * (each person their own). Neither shows pay. */
export const AREAS: readonly Area[] = [
  { id: "setup.calsync", section: "setup", group: "pay",
    label: { en: "Calendar sync", ar: "مزامنة التقويم" }, status: "live",
    archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "calsync" },
    keywords: "calendar sync google outlook demo calendar out of " +
      "office busy time direction connector leave" },
  { id: "me.calsync", section: "me", group: "mine",
    label: { en: "Synced calendar", ar: "تقويمي" }, status: "live",
    archetype: "RT", roles: ["employee", "manager", "hr", "gm"],
    route: { section: "calsync", rest: ["mine"] },
    keywords: "my calendar out of office busy blocks sync leave" },
];
