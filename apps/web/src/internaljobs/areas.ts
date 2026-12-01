// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The internal job board (hiring extra `internal`). Both ids start with
 * `hireplus.internal.`, so they are hidden while the switch is off. The
 * board is for everyone but IT; the settings are for HR (edit) and the
 * General manager (read), and IT has none of them.
 */
export const AREAS: readonly Area[] = [
  { id: "hireplus.internal.board", section: "people", group: "hiring",
    label: { en: "Internal job board", ar: "لوحة الوظائف الداخلية" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee"],
    route: { section: "internal-jobs" },
    keywords: "internal job board vacancy position open role apply " +
      "interested staff transfer internal candidate hiring manager" },
  { id: "hireplus.internal.settings", section: "setup", group: "people",
    label: { en: "Internal job board settings",
      ar: "إعدادات لوحة الوظائف الداخلية" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "internal-jobs", rest: ["settings"] },
    keywords: "internal job board settings window days internal first " +
      "tell hiring manager notice" },
];
