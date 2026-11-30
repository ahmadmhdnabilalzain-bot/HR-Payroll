// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { personFor } from "../demo/time-off";
import type { Area } from "../nav/types";
import { waitingCount } from "./feeds";

/** Terms and categories: HR acts, the General manager signs off, a
 * person reads their own under "Me". The IT manager has none. */
export const AREAS: readonly Area[] = [
  { id: "people.terms", section: "people", group: "team",
    label: { en: "Terms and categories", ar: "الشروط والفئات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "pterms", rest: ["people"] },
    count: (c) => waitingCount(c.data, c.state),
    keywords: "employment terms pay terms probation notice hours shift " +
      "category contingent agency contractor permanent fixed-term " +
      "part-time intern sign off" },
  { id: "setup.pterms", section: "setup", group: "pay",
    label: { en: "Payroll policy defaults", ar: "القيم الافتراضية للرواتب" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "pterms" },
    keywords: "payroll policy overtime rounding cap defaults version" },
  { id: "setup.pterms-categories", section: "setup", group: "people",
    label: { en: "Employee categories", ar: "فئات الموظفين" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "pterms", rest: ["categories"] },
    keywords: "category flags headcount leave gratuity contingent " +
      "agency contractor" },
  { id: "reports.pterms-category", section: "reports", group: "people",
    label: { en: "Employees by category", ar: "الموظفون حسب الفئة" },
    status: "live", archetype: "RP", roles: ["hr", "gm"], noIt: true,
    route: { section: "pterms", rest: ["report"] },
    blurb: "How many people are in each employee category today.",
    keywords: "category report count contingent headcount" },
  { id: "me.pterms", section: "me", group: "mine",
    label: { en: "My terms", ar: "شروطي" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: (c) => ({ section: "pterms", rest: ["person",
      personFor(c.data, c.state.role)] }),
    keywords: "my terms pay terms probation notice hours category" },
];
