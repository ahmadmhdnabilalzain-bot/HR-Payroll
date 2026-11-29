// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { personFor } from "../demo/time-off";
import { warnWaiting } from "./feeds";

/** Warnings: HR acts, the General manager reads; a person reads their
 * own letters under "Me". The IT manager has neither (no pay is shown,
 * but the case is a personnel record). */
export const AREAS: readonly Area[] = [
  { id: "time.warnings", section: "time", group: "attendance",
    label: { en: "Warnings", ar: "الإنذارات" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"],
    route: { section: "warnings" },
    count: (c) => warnWaiting(c.data, c.state),
    keywords: "warning caution letter late lateness absence discipline " +
      "disciplinary penalty grievance sanction hours below standard" },
  { id: "me.warnings", section: "me", group: "mine",
    label: { en: "My warnings", ar: "إنذاراتي" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: (c) => ({ section: "warnings", rest: ["person",
      personFor(c.data, c.state.role)] }),
    keywords: "my warning letter caution statement grievance discipline" },
];
