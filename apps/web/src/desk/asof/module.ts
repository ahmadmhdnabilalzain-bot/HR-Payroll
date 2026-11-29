// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * The company on a date (as-of scrubber, LEDGER 24n). On for every
 * sector by default; a tenant switches it off in its configuration
 * (`modules["desk-asof"].enabled`). It records nothing.
 */
export default defineModule({
  id: IDEA,
  title: "The company on a date",
  requires: ["desk"],
  permissions: ["desk.asof"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.asof", section: "people", group: "insight",
      label: { en: "Company by date", ar: "الشركة حسب التاريخ" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("asof"),
      keywords: "as of date scrubber past future headcount who was " +
        "employed liability end of service history snapshot time travel" },
  ]),
});
