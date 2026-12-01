// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The mileage Setup page, under Expenses (the Pay group of Setup). It
 * opens for HR and the General manager even while the switch is off,
 * since that is where it is switched on. It shows pay rates: `noIt`.
 */
export const AREAS: readonly Area[] = [
  { id: "mileage.setup", section: "setup", group: "pay",
    label: { en: "Mileage claims", ar: "مطالبات المسافة" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "mileage", rest: ["setup"] },
    keywords: "mileage distance kilometre km rate per km expense claim " +
      "from to place connector مسافة كيلومتر مطالبة" },
];
