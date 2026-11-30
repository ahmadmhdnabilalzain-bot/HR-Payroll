// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../types";

/**
 * Setup: the WPS route (the web side of the company's
 * wps-route setting). HR and the General manager only; the IT manager
 * does not inherit it.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.wps-route", section: "setup", group: "pay",
    label: { en: "WPS route", ar: "مسار نظام حماية الأجور" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "setup", rest: ["wps-route"] },
    keywords: "wps route required excluded not confirmed sif bank " +
      "evidence" },
];
