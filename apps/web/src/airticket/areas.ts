// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { atWaitingFor } from "./logic";

/** Four pages. The setup page always opens; the others stand behind a
 * wall (heading and one line) while the allowance is switched off. */
export const AREAS: readonly Area[] = [
  { id: "airticket.mine", section: "me", group: "mine",
    label: { en: "My air ticket", ar: "تذكرة السفر الخاصة بي" },
    status: "live", archetype: "custom", noIt: true,
    roles: ["employee", "manager", "hr", "gm"],
    route: { section: "airticket", rest: ["my"] },
    keywords: "air ticket allowance flight home leave claim balance " +
      "تذكرة سفر مخصص" },
  { id: "airticket.register", section: "people", group: "team",
    label: { en: "Air ticket register", ar: "سجل تذاكر السفر" },
    status: "live", archetype: "LF", noIt: true,
    roles: ["manager", "hr", "gm"],
    route: { section: "airticket", rest: ["register"] },
    keywords: "air ticket allowance balance accrual entitlement " +
      "register team تذكرة سفر رصيد" },
  { id: "airticket.claims", section: "people", group: "requests",
    label: { en: "Air ticket claims", ar: "مطالبات تذاكر السفر" },
    status: "live", archetype: "LF", noIt: true,
    roles: ["manager", "hr", "gm"],
    route: { section: "airticket", rest: ["claims"] },
    count: (c) => atWaitingFor(c.data, c.state).length,
    keywords: "air ticket claim queue sign off book decline " +
      "مطالبة تذكرة سفر" },
  { id: "airticket.setup", section: "setup", group: "pay",
    label: { en: "Air ticket entitlements", ar: "استحقاقات تذاكر السفر" },
    status: "live", archetype: "ST", noIt: true, roles: ["hr", "gm"],
    route: { section: "airticket", rest: ["setup"] },
    keywords: "air ticket entitlement allowance grade default forfeit " +
      "cash in lieu setup استحقاق تذكرة سفر" },
];
