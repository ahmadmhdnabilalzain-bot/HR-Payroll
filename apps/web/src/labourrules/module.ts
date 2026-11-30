// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { labourRulesAudit } from "./audit";
import { LABOUR_RULES_INITIAL, type LabourRulesSlice } from "./model";
import { reduceLabourRules, type LrAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends LabourRulesSlice {}
  interface ActionMap { labourrules: LrAction }
  interface SectionMap { labourrules: true }
}

/**
 * Labour rules: hire reminders, the end of employment, notice with
 * leave and a statutory reference, each worked out "as we read it"
 * from the engine's labour-rules pack with its source. A reminder is
 * the company's own, never a filing; a figure the sources do not
 * confirm shows "Not computed" with the reason. HR and the General
 * manager only. New records start empty: the default story is
 * untouched.
 */
const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "labourrules" as const, rest });

const AREAS: readonly Area[] = [
  { id: "people.labour-hire", section: "people", group: "compliance",
    label: { en: "Hire reminders", ar: "تذكيرات التعيين" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("hire"),
    keywords: "hire reminders work permit application renewal transfer " +
      "entry status change mohre dates company reminder" },
  { id: "people.labour-exit", section: "people", group: "compliance",
    label: { en: "Leavers and dues", ar: "المغادرون والمستحقات" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("exit"),
    keywords: "leavers dues 14 days cancel work permit residence grace " +
      "icp settlement due date reminder" },
  { id: "people.labour-notice", section: "people", group: "compliance",
    label: { en: "Notice and leave", ar: "الإشعار والإجازة" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("notice"),
    keywords: "notice period leave article 35 start last working day " +
      "agreed otherwise resignation" },
  { id: "reports.labour-reference", section: "reports", group: "people",
    label: { en: "Statutory reference", ar: "المرجع النظامي" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("reference"),
    blurb: "Figures and steps from the official texts we read, with " +
      "their sources and what we do not compute.",
    keywords: "statutory reference iloe unemployment insurance wps 85 " +
      "percent paid test annex gcc emiratisation not computed" },
];

export default defineModule({
  id: "labourrules",
  sections: ["labourrules"],
  slices: () => [
    slice<LrAction>({ id: "labourrules", initial: LABOUR_RULES_INITIAL,
      types: { lr: true }, reduce: reduceLabourRules }),
  ],
  areas: () => [{ group: "labourrules", areas: AREAS }],
  audit: () => [audit<LrAction>({ lr: true },
    (a, c) => labourRulesAudit(a, c))],
});
