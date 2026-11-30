// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { partTimeAudit } from "./audit";
import { PARTTIME_INITIAL, type PartTimeSlice } from "./model";
import { reducePartTime, type PartTimeAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends PartTimeSlice {}
  interface ActionMap { parttime: PartTimeAction }
  interface SectionMap { parttime: true }
}

/**
 * Part-time workers (contract hours, with annual leave and gratuity
 * previews) and the probation check. HR and the General manager only;
 * the IT manager sees no pay. Records start empty and the previews
 * change no payslip, leave balance or figure.
 */
const AREAS: readonly Area[] = [
  { id: "people.part-time", section: "people", group: "hiring",
    label: { en: "Part-time workers", ar: "العاملون بدوام جزئي" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "parttime" },
    keywords: "part-time part time contract hours week annual leave " +
      "pro rata gratuity share flexible work preview" },
  { id: "people.probation-check", section: "people", group: "hiring",
    label: { en: "Probation check", ar: "فحص فترة التجربة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "parttime", rest: ["probation"] },
    keywords: "probation check second probation same employer six " +
      "months counts toward service article 9" },
];

export default defineModule({
  id: "parttime",
  sections: ["parttime"],
  slices: () => [
    slice<PartTimeAction>({ id: "parttime", initial: PARTTIME_INITIAL,
      types: { pt: true }, reduce: reducePartTime }),
  ],
  areas: () => [{ group: "parttime", areas: AREAS }],
  audit: () => [audit<PartTimeAction>({ pt: true },
    (a, c) => partTimeAudit(a, c))],
});
