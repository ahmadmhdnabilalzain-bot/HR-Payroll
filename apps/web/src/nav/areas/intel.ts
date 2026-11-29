// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "intel" as const, rest });

/**
 * Intelligence and governance (docs/specs/2026-11-29-intel-governance.md).
 * Each area names its tenant module: an off module leaves no link (the
 * registry drops it) and a typed link says "not switched on". No area
 * has a count: none of this is an approval, so no "Waiting for a
 * decision" figure moves.
 */
export const AREAS: readonly Area[] = [
  { id: "intel.fraud", section: "people", group: "checks", module: "fraud",
    label: { en: "Payroll checks", ar: "فحوصات الرواتب" },
    status: "live", archetype: "custom", roles: OFFICE, route: at("fraud"),
    keywords: "ghost employee fraud duplicate account iban phone emirates " +
      "id needs checking payroll check dormant new joiner no papers" },
  { id: "intel.passport", section: "people", group: "checks",
    module: "passport",
    label: { en: "Site passport", ar: "جواز الموقع" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("passport"),
    keywords: "client site credential passport cleared dispatch medical " +
      "safety induction licence roster blocked warned" },
  { id: "intel.binder", section: "people", group: "checks",
    module: "binder",
    label: { en: "Case binder", ar: "ملف القضية" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("binder"),
    keywords: "labour dispute evidence binder dossier case file warnings " +
      "attendance acknowledgements letterhead hash access log" },
  { id: "intel.stepup", section: "pay", group: "controls",
    module: "stepup",
    label: { en: "Step-up approval", ar: "موافقة معززة" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("step-up"),
    keywords: "step up approval iban change bank account bonus off cycle " +
      "second device confirmation cooling off urgent voice maker checker" },
  { id: "intel.latency", section: "reports", group: "process",
    module: "latency",
    label: { en: "Approval speed", ar: "سرعة الموافقات" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("latency"),
    keywords: "approval latency heatmap how long approvals wait " +
      "department leave expense hire process" },
  { id: "intel.routing", section: "reports", group: "process",
    module: "routing",
    label: { en: "Approval routing", ar: "توجيه الموافقات" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("routing"),
    keywords: "approval routing delegate stand in on leave late service " +
      "time reroute proposal" },
  { id: "intel.law", section: "reports", group: "process",
    module: "lawwatch",
    label: { en: "Law watch", ar: "متابعة القوانين" },
    status: "live", archetype: "custom", roles: OFFICE, route: at("law"),
    keywords: "law change watch handbook policy redline source mohre " +
      "legislation fta central bank sign off suggested" },
  { id: "intel.gov-settings", section: "reports", group: "process",
    label: { en: "Governance settings", ar: "إعدادات الحوكمة" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("governance-settings"),
    keywords: "governance settings modules switched on windows minimum " +
      "group cooling off service time retention" },
];
