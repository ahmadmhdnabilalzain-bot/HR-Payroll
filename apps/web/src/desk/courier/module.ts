// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Print-and-courier queue (LEDGER 24n). On for every sector by default;
 * a tenant switches it off in its configuration
 * (`modules["desk-courier"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Paper letters and courier runs",
  requires: ["desk"],
  permissions: ["desk.courier"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.courier", section: "people", group: "requests",
      label: { en: "Paper letters", ar: "الخطابات الورقية" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("courier"),
      keywords: "wet ink original paper letter print sign stamp courier " +
        "run sheet typing centre embassy hand over delivered queue" },
  ]),
});
