// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Decision trees: which leave or letter fits (LEDGER 24n). On for every
 * sector by default; a tenant switches it off in its configuration
 * (`modules["desk-trees"].enabled`). It records nothing, so it writes
 * no audit line.
 */
export default defineModule({
  id: IDEA,
  title: "Which leave or letter do I need",
  requires: ["desk"],
  permissions: ["desk.trees"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.trees", section: "me", group: "mine",
      label: { en: "Leave or letter?", ar: "إجازة أم خطاب؟" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee", "it"], route: at("trees"),
      keywords: "decision tree which leave which letter question " +
        "handbook policy answer sick annual maternity certificate noc" },
  ]),
});
