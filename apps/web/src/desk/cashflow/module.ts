// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Payroll cash-flow forecast (LEDGER 24i). On for every sector by
 * default; a tenant switches it off in its configuration
 * (`modules["desk-cashflow"].enabled`). It forecasts and alerts only.
 */
export default defineModule({
  id: IDEA,
  title: "Payroll cash-flow forecast",
  requires: ["desk"],
  permissions: ["desk.cashflow"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.cashflow", section: "pay", group: "month",
      label: { en: "Cash cover for pay dates",
        ar: "تغطية السيولة لتواريخ الرواتب" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("cashflow"),
      keywords: "cash flow forecast payroll bank balance receivables " +
        "pay date cover short alert margin finance" },
  ]),
});
