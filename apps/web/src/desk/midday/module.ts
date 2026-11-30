// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Heat-index midday-break evidence (LEDGER 24i). On for every sector by
 * default; a tenant switches it off in its configuration
 * (`modules["desk-midday"].enabled`). It keeps evidence and claims no
 * compliance.
 */
export default defineModule({
  id: IDEA,
  title: "Midday-break evidence on hot days",
  requires: ["desk"],
  permissions: ["desk.midday"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.midday", section: "people", group: "checks",
      label: { en: "Midday-break evidence",
        ar: "أدلة استراحة منتصف النهار" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("midday"),
      keywords: "midday break heat index hot day outdoor shifts roster " +
        "evidence summer heat stress weather" },
  ]),
});
