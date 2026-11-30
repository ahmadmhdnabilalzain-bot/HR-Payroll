// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

/**
 * SEC-005: the second step. HR and the General manager edit; the IT
 * manager reads (the page shows no pay).
 */
export const AREAS: readonly Area[] = [
  { id: "setup.second-step", section: "setup", group: "access",
    label: { en: "Second step", ar: "الخطوة الثانية" }, status: "live",
    archetype: "ST", roles: ["hr", "gm", "it"],
    route: { section: "second-step" },
    keywords: "second step code mfa confirm identity sign off bank " +
      "detail pay run test code security الخطوة الثانية رمز" },
];
