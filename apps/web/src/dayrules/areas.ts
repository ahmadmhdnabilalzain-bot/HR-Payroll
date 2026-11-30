// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** Setup, Time rules: the client's day and overtime policy; and Time,
 * Attendance: the days of a month classified from the hours. Both are
 * HR and the General manager; the IT manager sees no pay. */
export const AREAS: readonly Area[] = [
  { id: "setup.day-rules", section: "setup", group: "time",
    label: { en: "Day rules",
      ar: "سياسة اليوم والعمل الإضافي" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "dayrules" },
    keywords: "half day absence standard day break overtime window " +
      "night holiday premium tolerance grace late early client policy " +
      "نصف يوم غياب عمل إضافي ليلي مهلة" },
  { id: "time.days-from-hours", section: "time", group: "attendance",
    label: { en: "Days from hours", ar: "الأيام من الساعات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "dayrules", rest: ["days"] },
    keywords: "classify month absence half day below standard full " +
      "unjustified days of pay try a day overtime night " +
      "تصنيف الأيام غياب نصف يوم" },
];
