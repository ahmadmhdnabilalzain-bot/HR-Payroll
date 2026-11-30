import type { Area } from "../types";

/**
 * PLT-006: configuration versions. HR, the General manager and the IT
 * manager read the history of the company's settings. Arabic is
 * authored by Claude and needs native review.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.config-versions", section: "setup", group: "data",
    label: { en: "Configuration versions",
      ar: "إصدارات الإعدادات" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "it"],
    route: { section: "config-versions" },
    keywords: "PLT-006 configuration versions history diff rollback " +
      "settings hash إصدارات إعدادات" },
];
