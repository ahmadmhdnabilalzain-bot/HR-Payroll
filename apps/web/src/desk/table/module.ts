// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Prompt-to-view: a staff table from a sentence (LEDGER 24n). On for
 * every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-table"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Build a staff table from a sentence",
  requires: ["desk"],
  permissions: ["desk.table"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.table", section: "people", group: "insight",
      label: { en: "Build a staff table", ar: "جدول الموظفين بالكلمات" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("table"),
      keywords: "prompt to view build table list filter ask question " +
        "staff who joined probation department role export" },
  ]),
});
