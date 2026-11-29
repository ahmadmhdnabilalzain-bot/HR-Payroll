// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Agency placements (recruitment-agency tracker, LEDGER 24k). On for
 * every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-agency"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Agency placements and guarantees",
  requires: ["desk"],
  permissions: ["desk.agency"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.agency", section: "people", group: "hiring",
      label: { en: "Agency placements", ar: "التعيينات عبر الوكالات" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("agency"),
      keywords: "recruitment agency placement guarantee period fee " +
        "replacement credit note resign leaver hold payable" },
  ]),
});
