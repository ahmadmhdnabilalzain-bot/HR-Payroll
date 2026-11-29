// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Fuel and upkeep anomalies, fuel part (LEDGER 24k). On for every
 * sector by default; a tenant switches it off in its configuration
 * (`modules["desk-fuel"].enabled`). It also needs the fleet module: the
 * page says so when the fleet is off.
 */
export default defineModule({
  id: IDEA,
  title: "Fuel card fills worth a question",
  requires: ["desk"],
  permissions: ["desk.fuel"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.fuel", section: "people", group: "checks",
      label: { en: "Fuel card fills", ar: "عمليات تعبئة الوقود" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("fuel"),
      keywords: "fuel card fill vehicle car anomaly workshop driver " +
        "second fill flag fleet cost question" },
  ]),
});
