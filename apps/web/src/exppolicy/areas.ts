// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The expense policy pages. Setup opens for HR and the General manager
 * even while the policy is off (it is where it is switched on); the
 * other pages show a plain "off" page until then. Pay figures: `noIt`.
 * A finance seat is added to the grant list in nav/seats.ts by the
 * controller (that list is shared), naming these two area ids.
 */
export const AREAS: readonly Area[] = [
  { id: "exppolicy.setup", section: "setup", group: "pay",
    label: { en: "Expense policy", ar: "سياسة المصروفات" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "exppolicy", rest: ["setup"] },
    keywords: "expense limits grade category receipt over limit block " +
      "flag policy versions مصروفات حد إيصال" },
  { id: "exppolicy.breaches", section: "pay", group: "controls",
    label: { en: "Policy breaches", ar: "مخالفات سياسة المصروفات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "exppolicy", rest: ["breaches"] },
    keywords: "expense claim breach over limit receipt missing " +
      "duplicate exception sign off return مخالفة" },
  { id: "exppolicy.reports", section: "reports", group: "finance",
    label: { en: "Expense reports",
      ar: "المصروفات حسب الشخص والفئة ومركز التكلفة" },
    status: "live", archetype: "RP", roles: ["hr", "gm"], noIt: true,
    route: { section: "exppolicy", rest: ["reports"] },
    blurb: "What people claimed, by person, category and cost centre.",
    keywords: "expense report cost centre category person month csv " +
      "تقرير مصروفات مركز تكلفة" },
  { id: "exppolicy.mine", section: "me", group: "mine",
    label: { en: "My claim checks", ar: "فحوصات مطالباتي" },
    status: "live", archetype: "custom", roles: ["employee"], noIt: true,
    route: { section: "exppolicy", rest: ["mine"] },
    keywords: "my expense claims policy check breach" },
];
