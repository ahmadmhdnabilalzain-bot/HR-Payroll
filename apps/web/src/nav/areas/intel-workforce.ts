// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "intel" as const, rest });

/**
 * Workforce intelligence (docs/specs/2026-11-29-intel-workforce.md):
 * four modules, each registered with its own tenant flag (`module`),
 * so a client that does not buy one sees no link, tile or search hit.
 * HR and the General manager only. Org merge has a second, totals-only
 * area for the chairman's read-only board. None of these is an approval:
 * no count here joins "Waiting for a decision".
 */
export const AREAS: readonly Area[] = [
  { id: "intel.whatif", section: "people", group: "moves",
    label: { en: "Labour-law what-if", ar: "محاكاة قانون العمل" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    module: "intel.whatif", route: at("whatif"),
    keywords: "what if simulator termination contract change hours " +
      "notice end of service gratuity settlement probation compensation " +
      "deduction cap checklist authorised individual non-objection" },
  { id: "intel.org-merge", section: "people", group: "team",
    label: { en: "Structure sandbox", ar: "مساحة تجربة الهيكل" },
    status: "live", archetype: "custom", roles: ["hr"], noIt: true,
    module: "intel.org-merge", route: at("merge"),
    keywords: "org merge sandbox restructure draft departments roles " +
      "duplicate redundancy severance notice cost reporting line grade" },
  { id: "intel.org-merge-shared", section: "people", group: "team",
    label: { en: "Shared structure drafts", ar: "مسودات الهيكل المشتركة" },
    status: "live", archetype: "custom", roles: ["gm"], noIt: true,
    module: "intel.org-merge", route: at("merge-shared"),
    keywords: "org merge draft shared totals chairman read only" },
  { id: "intel.emiratisation", section: "reports", group: "analysis",
    label: { en: "Emiratisation optimiser", ar: "محسن التوطين" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    module: "intel.emiratisation", route: at("emiratisation"),
    keywords: "emiratisation emirati share target gap posts hire " +
      "nafis mohre cbuae banks insurers sector 45 30" },
  { id: "intel.pay-equity", section: "reports", group: "analysis",
    label: { en: "Pay equity", ar: "عدالة الأجور" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    module: "intel.pay-equity", route: at("equity"),
    keywords: "pay equity gap gender nationality tenure appraisal " +
      "unexplained like for like closing the gap proposal" },
  { id: "intel.settings", section: "setup", group: "people",
    label: { en: "Workforce intelligence", ar: "ذكاء القوى العاملة" },
    status: "live", archetype: "custom", roles: ["hr"], noIt: true,
    route: at("settings"),
    keywords: "workforce intelligence settings modules flags " +
      "emiratisation target counting rule regulated roles source" },
];
