// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * Projects: the list, the status page of each project and the resource
 * grid live in Time, for HR, the General manager and managers. They
 * show hours and people's load, never pay, and the IT manager sees
 * none of it. The module is off by default (no sector turns it on).
 */
export const AREAS: readonly Area[] = [
  { id: "time.projects", section: "time", group: "projects",
    label: { en: "Projects", ar: "المشاريع" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], route: { section: "projects" },
    keywords: "projects phases tasks plan client internal progress " +
      "hours planned overdue status مشاريع مراحل مهام خطة" },
  { id: "time.project-resources", section: "time", group: "projects",
    label: { en: "Resource grid", ar: "شبكة الموارد" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"],
    route: { section: "projects", rest: ["resources"] },
    keywords: "resource grid capacity over under week planned hours " +
      "leave shifts workload شبكة الموارد الطاقة الحمل" },
];
