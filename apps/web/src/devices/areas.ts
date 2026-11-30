// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The IT manager runs the clock feeds (navigation map, section 1), so
 * the two device pages are in IT's Operations panel. HR and the General
 * manager open the same pages from the HR inbox row that appears once a
 * punch is waiting, and by their links; the panels HR and the General
 * manager see, and so the default story's golden text, are unchanged.
 */
export const AREAS: readonly Area[] = [
  { id: "time.devices", section: "time", group: "attendance",
    label: { en: "Attendance devices", ar: "أجهزة الحضور" },
    status: "live", archetype: "LF", roles: ["it"],
    route: { section: "devices" },
    keywords: "device reader biometric face fingerprint card kiosk " +
      "badge register import punches terminal" },
  { id: "time.device-punches", section: "time", group: "attendance",
    label: { en: "Device punches", ar: "بصمات الأجهزة" },
    status: "live", archetype: "LF", roles: ["it"],
    // A function route: the route guard keys on static routes only, so
    // HR and the General manager may still open the page by its link.
    route: () => ({ section: "devices", rest: ["match"] }),
    count: (c) => c.state.devicePunches.filter((p) =>
      p.state === "awaiting").length,
    keywords: "device punches match badge unmatched decline import" },
];
