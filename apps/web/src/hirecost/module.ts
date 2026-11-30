// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { hireCostAudit } from "./audit";
import { HIRECOST_INITIAL, type HireCostSlice } from "./model";
import { reduceHireCost, type HireCostAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends HireCostSlice {}
  interface ActionMap { hirecost: HireCostAction }
  interface SectionMap { hirecost: true }
}

/**
 * Cost of hire beyond the hiring budget, the Emiratisation plan on a
 * requisition, and the client's candidate-data retention setting
 * (LEDGER 24dm, built on 24ak: nothing is deleted). HR and the General
 * manager only; the IT manager sees no pay and no candidate data. New
 * records start empty, so the default story is untouched.
 */
const AREAS: readonly Area[] = [
  { id: "people.hire-cost", section: "people", group: "hiring",
    label: { en: "Hiring costs", ar: "تكاليف التوظيف" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "hirecost" },
    keywords: "cost of hire agency fee adverts interview time relocation " +
      "visa permit government fees recruiting spend per hire" },
  { id: "people.hire-emirati", section: "people", group: "hiring",
    label: { en: "Emiratisation plan", ar: "خطة التوطين" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "hirecost", rest: ["emirati"] },
    keywords: "emiratisation plan requisition post planned for an " +
      "emirati target count projection nafis" },
  { id: "reports.hire-cost", section: "reports", group: "people",
    label: { en: "Cost per hire", ar: "تكلفة التعيين الواحد" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "hirecost", rest: ["report"] },
    blurb: "What finding each person cost, by department and month, " +
      "beside the hiring budget.",
    keywords: "cost per hire report department month hiring budget " +
      "recruiting spend" },
  { id: "setup.candidate-retention", section: "setup", group: "people",
    label: { en: "Candidate data retention", ar: "الاحتفاظ ببيانات المرشحين" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "hirecost", rest: ["retention"] },
    keywords: "candidate data retention how long keep personal data " +
      "storage limitation pdpl erase request review due" },
];

export default defineModule({
  id: "hirecost",
  sections: ["hirecost"],
  slices: () => [
    slice<HireCostAction>({ id: "hirecost", initial: HIRECOST_INITIAL,
      types: { hc: true }, reduce: reduceHireCost }),
  ],
  areas: () => [{ group: "hirecost", areas: AREAS }],
  audit: () => [audit<HireCostAction>({ hc: true },
    (a, c) => hireCostAudit(a, c))],
});
