// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const at = (rest: string) =>
  ({ section: "partleave" as const, rest: [rest] });

/**
 * Part-day leave (LEA-020). Pages sit under Time off; with the feature
 * off they show the standard wall, and the Setup page always opens.
 * No area shows to the IT manager: a request names a person's pay.
 */
export const AREAS: readonly Area[] = [
  { id: "time.partleave", section: "time", group: "leave",
    label: { en: "Part-day leave", ar: "إجازة جزء من اليوم" },
    status: "live", archetype: "custom", noIt: true,
    roles: ["hr", "gm", "manager", "employee"], route: at("mine"),
    keywords: "part day hourly half day first half second half hours " +
      "leave request annual unpaid LEA-020" },
  { id: "time.partleave-signoff", section: "time", group: "leave",
    label: { en: "Part-day sign off",
      ar: "إجازات جزء من اليوم للتوقيع" },
    status: "live", archetype: "custom", noIt: true,
    roles: ["hr", "gm", "manager"], route: at("signoff"),
    keywords: "part day hourly half day sign off queue manager team" },
  { id: "time.partleave-book", section: "time", group: "leave",
    label: { en: "Part-day booking",
      ar: "إجازات جزء من اليوم للحجز" },
    status: "live", archetype: "custom", noIt: true, roles: ["hr"],
    route: at("book"),
    keywords: "part day hourly half day book booking queue hr" },
  { id: "setup.partleave", section: "setup", group: "pay",
    label: { en: "Part-day leave settings",
      ar: "إعدادات إجازة جزء من اليوم" },
    status: "live", archetype: "ST", noIt: true, roles: ["hr", "gm"],
    route: at("setup"),
    keywords: "part day hourly half day switch on minimum length " +
      "hours allowed halves only settings" },
];
