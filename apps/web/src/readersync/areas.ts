// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The IT manager runs the clock feeds (navigation map, section 1), so
 * the reader sync pages, and the health tile on the first of them, are
 * in IT's Operations panel only. HR and the General manager open the
 * same pages by their links; the panels HR and the General manager see,
 * and so the default story's golden text, are unchanged.
 */
export const AREAS: readonly Area[] = [
  { id: "time.readers", section: "time", group: "attendance",
    label: { en: "Reader sync", ar: "مزامنة أجهزة القراءة" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "it"],
    route: { section: "readers" },
    keywords: "reader sync live biometric face fingerprint card kiosk " +
      "demo reader connector health cursor" },
  { id: "time.reader-runs", section: "time", group: "attendance",
    label: { en: "Reader sync log", ar: "سجل مزامنة أجهزة القراءة" },
    status: "live", archetype: "LF", roles: ["it"],
    // A function route: the route guard keys on static routes only, so
    // HR and the General manager may still open the page by its link.
    route: () => ({ section: "readers", rest: ["runs"] }),
    count: (c) => c.state.readerRuns.filter((r) => r.status === "failed" &&
      !r.retried).length,
    keywords: "reader sync log runs errors retry failed offline" },
];
