// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * First weeks (relocation timeline and onboarding track, LEDGER 24k and
 * 24n). On for every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-landing"].enabled`), and then it has no
 * area, no palette entry and no route.
 */
export default defineModule({
  id: IDEA,
  title: "First weeks of a new starter",
  requires: ["desk"],
  permissions: ["desk.landing"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.landing", section: "people", group: "moves",
      label: { en: "First weeks", ar: "الأسابيع الأولى" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager"], route: at("landing"),
      keywords: "new starter joiner onboarding relocation first weeks " +
        "welcome visa medical emirates id laptop checklist timeline" },
    { id: "desk.my-landing", section: "me", group: "mine",
      label: { en: "My first weeks", ar: "أسابيعي الأولى" },
      status: "live", archetype: "custom", roles: ["employee", "manager"],
      route: at("landing"),
      keywords: "my first weeks onboarding new joiner steps" },
  ]),
});
