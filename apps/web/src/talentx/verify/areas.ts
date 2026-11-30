// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../../nav/types";

/**
 * Background checks (talent extra `verify`). The ids start with
 * `verify.`, so they are hidden while the switch is off. HR edits, the
 * General manager reads and signs off holds, a hiring manager sees a
 * chip only. The IT manager has none of it.
 */
export const AREAS: readonly Area[] = [
  { id: "verify.cases", section: "people", group: "hiring",
    label: { en: "Background checks", ar: "التحقق من الخلفية" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "manager"],
    route: { section: "talent-verify" },
    keywords: "background check verification case candidate consent " +
      "documents identity employment education reference criminal " +
      "record clearance demo provider hold sign off cleared" },
  { id: "verify.settings", section: "setup", group: "people",
    label: { en: "Background check settings",
      ar: "إعدادات التحقق من الخلفية" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "talent-verify", rest: ["settings"] },
    keywords: "background check settings check types retention months " +
      "demo provider" },
];
