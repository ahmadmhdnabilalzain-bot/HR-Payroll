// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const HR_GM = ["hr", "gm"] as const;
const ALL = ["hr", "gm", "manager", "employee", "it"] as const;
const at = (...rest: string[]) => ({ section: "intel" as const, rest });

/**
 * People and culture intelligence (spec docs/specs/2026-11-29-intel-
 * people-culture.md). Every area names its module (`flag`), so a module
 * that is switched off leaves no link, count or search hit. None has a
 * count: nothing here is "Waiting for a decision". IT is listed only
 * where it raises a concern; it sees no personal content here.
 */
export const AREAS: readonly Area[] = [
  { id: "intel.exit", section: "people", group: "moves",
    flag: "exit.regulated",
    label: { en: "Regulated exits", ar: "مغادرة الوظائف الخاضعة للرقابة" },
    status: "live", archetype: "custom", roles: HR_GM, route: at("exit"),
    keywords: "regulated exit authorised individual central bank " +
      "non-objection resignation five business days exit interview " +
      "clearance settlement access" },
  { id: "intel.knowledge", section: "people", group: "moves",
    flag: "exit.knowledge",
    label: { en: "Leaver knowledge", ar: "معرفة المغادرين" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("knowledge"),
    keywords: "knowledge capture handover wiki leaver voice note " +
      "successor questions" },
  { id: "intel.survey", section: "people", group: "moves",
    flag: "exit.survey",
    label: { en: "Exit follow-up survey", ar: "استبيان ما بعد المغادرة" },
    status: "live", archetype: "custom", roles: HR_GM,
    route: at("survey"),
    keywords: "exit survey follow up 30 days anonymous reasons why left" },
  { id: "intel.alumni", section: "people", group: "hiring",
    flag: "alumni",
    label: { en: "Alumni", ar: "الخريجون" },
    status: "live", archetype: "custom", roles: ["hr"],
    route: at("alumni"),
    keywords: "alumni former staff boomerang rehire consent opening" },
  { id: "intel.decisions", section: "people", group: "insight",
    flag: "decisions",
    label: { en: "Decision log", ar: "سجل القرارات" },
    status: "live", archetype: "custom", roles: HR_GM,
    route: at("decisions"),
    keywords: "decision post-mortem expected outcome review hire " +
      "promotion budget learning" },
  { id: "intel.retention", section: "people", group: "insight",
    flag: "retention",
    label: { en: "Retention prompts", ar: "مؤشرات الاحتفاظ" },
    status: "live", archetype: "custom", roles: ["hr"],
    route: at("retention"),
    keywords: "retention risk indicators conversation absence overtime " +
      "pay position appraisal promotion" },
  { id: "intel.pulse", section: "people", group: "insight",
    flag: "pulse",
    label: { en: "Weekly pulse", ar: "نبض الأسبوع" },
    status: "live", archetype: "custom", roles: HR_GM, route: at("pulse"),
    keywords: "pulse mood friday anonymous group results" },
  { id: "intel.concerns", section: "people", group: "compliance",
    flag: "whistle",
    label: { en: "Concerns", ar: "البلاغات" },
    status: "live", archetype: "custom", roles: HR_GM,
    route: at("concerns"),
    keywords: "whistleblower concern report harassment bribery safety " +
      "fraud anonymous case reviewer escalate" },
  { id: "intel.room", section: "reports", group: "finance",
    flag: "dataroom",
    label: { en: "Data room", ar: "غرفة البيانات" },
    status: "live", archetype: "custom", roles: HR_GM, route: at("room"),
    keywords: "data room investor board documents link access log " +
      "contracts vesting gratuity liability confidential" },
  { id: "intel.esg", section: "reports", group: "people", flag: "esg",
    label: { en: "Workforce ESG report", ar: "تقرير القوى العاملة" },
    status: "live", archetype: "RP", roles: HR_GM, route: at("esg"),
    keywords: "esg gender pay parity emiratisation diversity commuting " +
      "emissions sustainability workforce report pdf csv excel" },
  { id: "intel.culture-settings", section: "setup", group: "data",
    label: { en: "Culture modules", ar: "وحدات الأفراد " +
      "والثقافة" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("culture-settings"),
    keywords: "modules switches flags consent retention reviewer " +
      "minimum group settings people culture" },
  { id: "me.pulse", section: "me", group: "mine", flag: "pulse",
    label: { en: "Weekly pulse", ar: "نبض الأسبوع" },
    status: "live", archetype: "custom", roles: ["manager", "employee"],
    route: at("pulse"), keywords: "pulse mood friday one tap anonymous" },
  { id: "me.retention", section: "me", group: "mine", flag: "retention",
    label: { en: "Team conversations", ar: "حوارات الفريق" },
    status: "live", archetype: "custom", roles: ["manager"],
    route: at("retention"),
    keywords: "retention prompts team conversation direct reports" },
  { id: "me.knowledge", section: "me", group: "mine", flag: "exit.knowledge",
    label: { en: "Leaver knowledge", ar: "معرفة المغادرين" },
    status: "live", archetype: "custom", roles: ["manager", "employee"],
    route: at("knowledge"),
    keywords: "knowledge handover wiki successor leaver" },
  { id: "me.concern", section: "me", group: "mine", flag: "whistle",
    label: { en: "Raise a concern", ar: "رفع بلاغ" },
    status: "live", archetype: "custom", roles: ALL, route: at("report"),
    keywords: "raise a concern whistleblower report anonymous case key " +
      "harassment bribery safety fraud" },
];

