// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * The in-app concierge (LEDGER 24g idea 12, first form: no outside
 * chat account). On for every sector by default; a tenant switches it
 * off in its configuration (`modules["desk-concierge"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Where do I go: say it in words",
  requires: ["desk"],
  permissions: ["desk.concierge"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.concierge", section: "me", group: "mine",
      label: { en: "Where do I go?", ar: "أين أذهب؟" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee", "it"],
      route: at("concierge"),
      keywords: "concierge help assistant ask find where how do i " +
        "words question navigate" },
  ]),
});
