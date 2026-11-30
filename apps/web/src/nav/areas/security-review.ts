// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

/**
 * SEC-020: Security review (Setup, Data and company). HR, the General
 * manager and the IT manager read it; the page changes nothing. It is
 * an in-house review and a mapping, not a certification.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.security-review", section: "setup", group: "data",
    label: { en: "Security review", ar: "المراجعة الأمنية" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "it"],
    route: { section: "security-review" },
    keywords: "SEC-020 security review bank questionnaire requirements " +
      "evidence mapping in-house vendor due diligence" },
];
