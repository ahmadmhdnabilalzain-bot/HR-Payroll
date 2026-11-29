// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const at = (...rest: string[]) => ({ section: "intel" as const, rest });

/**
 * The intelligence and operations pack (docs/specs/2026-11-29-intel-
 * ops.md). Every area belongs to a module (intel/ops/ops-modules.ts); a
 * module the company has switched off hides its areas (seat.hidden).
 * No count: nothing here is a decision in the approvals inbox, so
 * "Waiting for a decision" never moves. The IT manager sees none of the
 * people-insight pages (only the roll-call answer).
 */
export const AREAS: readonly Area[] = [
  { id: "intel.bus-factor", section: "people", group: "insight",
    label: { en: "Bus-factor", ar: "نقاط الاعتماد الفردي" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("bus-factor"),
    keywords: "bus factor single point failure who alone holds skill " +
      "approval access cross training succession risk" },
  { id: "intel.skills", section: "people", group: "insight",
    label: { en: "Skills and gigs", ar: "المهارات والمهام الداخلية" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("skills"),
    keywords: "skills graph matrix internal gig project match consent " +
      "opt in certificates training" },
  { id: "intel.ramp", section: "people", group: "insight",
    label: { en: "New-hire progress", ar: "تقدم الموظفين الجدد" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("ramp"),
    keywords: "time to productivity new hire milestones onboarding " +
      "ramp median first task first goal" },
  { id: "intel.one-on-one", section: "people", group: "insight",
    label: { en: "1-on-1 brief", ar: "ملخص الاجتماع الفردي" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("one-on-one"),
    keywords: "one to one 1-on-1 meeting brief agenda copilot actions " +
      "manager notes" },
  { id: "intel.role-creep", section: "people", group: "insight",
    label: { en: "Role review prompts", ar: "تنبيهات مراجعة الدور" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("role-creep"),
    keywords: "role creep scope grade review profile responsibilities " +
      "work outside role" },
  { id: "intel.contractors", section: "people", group: "insight",
    label: { en: "Contractor signals", ar: "مؤشرات المتعاقدين" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: at("contractors"),
    keywords: "contractor freelancer misclassification hidden employment " +
      "invoices fixed hours review" },
  { id: "intel.clash", section: "people", group: "insight",
    label: { en: "Calendar check", ar: "فحص تعارض التقويم" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("clash"),
    keywords: "holiday ramadan friday prayer clash meeting shift " +
      "deadline reduced hours leave warning" },
  { id: "intel.housing", section: "people", group: "insight",
    label: { en: "Housing and beds", ar: "السكن والأسرّة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: at("housing"),
    keywords: "housing accommodation bed space unit lease utility " +
      "move in move out occupancy" },
  { id: "intel.ppe", section: "people", group: "insight",
    label: { en: "Kit and uniform", ar: "المعدات والزي" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("ppe"),
    keywords: "ppe uniform kit protective equipment issue size expiry " +
      "reorder stock return" },
  { id: "intel.roll-call", section: "people", group: "insight",
    label: { en: "Roll-call", ar: "فحص السلامة" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "it"], route: at("roll-call"),
    keywords: "emergency roll call safe need help muster evacuation " +
      "site group escalate" },
  { id: "intel.my-skills", section: "me", group: "mine",
    label: { en: "My skills", ar: "مهاراتي" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: at("skills"),
    keywords: "my skills confirm edit opt in gig request" },
  { id: "intel.my-one-on-ones", section: "me", group: "mine",
    label: { en: "My 1-on-1s", ar: "اجتماعاتي الفردية" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: at("one-on-one"),
    keywords: "my one to one agenda meeting add topic" },
  { id: "intel.my-kit", section: "me", group: "mine",
    label: { en: "My kit", ar: "معداتي" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: at("ppe"), keywords: "my kit uniform protective equipment" },
  { id: "intel.my-roll-call", section: "me", group: "mine",
    label: { en: "Roll-call", ar: "فحص السلامة" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: at("roll-call"),
    keywords: "emergency roll call safe need help" },
  { id: "intel.ops-settings", section: "setup", group: "people",
    label: { en: "Insight and operations", ar: "الرؤى والعمليات" },
    status: "live", archetype: "custom", roles: ["hr"],
    route: at("ops-settings"), noIt: true,
    keywords: "insight operations modules switches sector holidays " +
      "ramadan friday prayer reorder municipal limit threshold" },
];
