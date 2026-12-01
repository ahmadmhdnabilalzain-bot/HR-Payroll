// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The forecast page, under the Pay controls group of the pay section (it
 * is not in the sales group, which belongs to the CRM and goes with it).
 * HR and the General manager only: it holds values and rates, so the IT
 * manager is outside (`noIt`, and the view's own guard).
 */
export const AREAS: readonly Area[] = [
  { id: "pay.forecast", section: "pay", group: "controls",
    label: { en: "Revenue forecast", ar: "توقعات الإيرادات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "forecast" },
    blurb: "A forecast by month from the sales pipeline and project " +
      "hours: best, expected and worst. Not booked revenue.",
    keywords: "forecast revenue pipeline project hours billing month " +
      "best expected worst scenario sales توقعات الإيرادات خط المبيعات" },
];
