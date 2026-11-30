// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const at = (...rest: string[]) => ({ section: "monitor" as const, rest });

/**
 * Error monitoring, the uptime status and the alert rules: for the IT
 * manager only. None holds pay or a name, so Hide amounts has nothing
 * to mask, and none is in the golden walk.
 */
export const AREAS: readonly Area[] = [
  { id: "monitor.errors", section: "reports", group: "analysis",
    label: { en: "Error monitoring", ar: "مراقبة الأخطاء" },
    status: "live", archetype: "custom", roles: ["it"], route: at(),
    blurb: "Errors from the app, grouped when they are the same error.",
    keywords: "monitoring errors fingerprint first seen count seat " +
      "route release crash exceptions demo source it" },
  { id: "monitor.uptime", section: "reports", group: "analysis",
    label: { en: "Uptime status", ar: "حالة التشغيل" },
    status: "live", archetype: "custom", roles: ["it"], route: at("uptime"),
    blurb: "Whether the service answered its checks, and when it did not.",
    keywords: "uptime status healthz readyz up down incidents checks " +
      "availability probe" },
  { id: "setup.monitor-rules", section: "setup", group: "connections",
    label: { en: "Alert rules", ar: "قواعد التنبيه" },
    status: "live", archetype: "custom", roles: ["it"], route: at("rules"),
    keywords: "alert rules threshold new error notify inbox it " +
      "monitoring" },
];
