// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../types";

/**
 * Setup: the salary file route (the web side of the company's
 * wps-route setting). HR and the General manager only; the IT manager
 * does not inherit it.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.wps-route", section: "setup", group: "pay",
    label: { en: "Salary file route", ar: "مسار ملف الرواتب" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "setup", rest: ["wps-route"] },
    keywords: "wps salary file route required excluded not confirmed " +
      "sif bank file evidence" },
];
