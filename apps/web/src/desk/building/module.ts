// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Building systems and energy (a connector port, LEDGER 24k). On for
 * every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-building"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Building and energy",
  requires: ["desk"],
  permissions: ["desk.building"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.building", section: "people", group: "checks",
      label: { en: "Building and energy", ar: "المبنى والطاقة" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("building"),
      keywords: "building energy occupancy zone kwh space floor " +
        "sensor meter close desk utilisation port" },
  ]),
});
