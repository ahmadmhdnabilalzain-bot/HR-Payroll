// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Short safety trainings (LEDGER 24i, English only until a native review
 * of any translation). On for every sector by default; a tenant
 * switches it off in its configuration
 * (`modules["desk-safety"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Short safety trainings with a tap to confirm",
  requires: ["desk"],
  permissions: ["desk.safety"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.safety", section: "people", group: "compliance",
      label: { en: "Short trainings", ar: "التدريبات القصيرة" },
      status: "live", archetype: "custom", roles: ["hr", "gm", "it"],
      route: at("safety"),
      keywords: "safety micro training short lifting slips fire exit " +
        "screen confirm read counts department" },
    { id: "desk.my-safety", section: "me", group: "mine",
      label: { en: "My short trainings", ar: "تدريباتي القصيرة" },
      status: "live", archetype: "custom", roles: ["manager", "employee"],
      route: at("safety"),
      keywords: "safety micro training short read confirm my" },
  ]),
});
