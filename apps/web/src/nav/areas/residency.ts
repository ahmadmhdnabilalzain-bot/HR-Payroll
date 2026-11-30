import type { Area } from "../types";

/**
 * SEC-019: the Data residency page. HR and the General manager
 * record it; the IT manager reads (every Setup area HR reaches is
 * open to IT). Nothing here names a provider or a place.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.residency", section: "setup", group: "data",
    label: { en: "Data residency", ar: "موقع البيانات" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], route: { section: "residency" },
    keywords: "data residency where data is kept hosting uae own server " +
      "client server note" },
];
