// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Work from tasks and time (LEDGER 24g idea 9, the narrow reading: a
 * person's own week). On for every sector by default; a tenant switches
 * it off in its configuration (`modules["desk-week"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "My week from tasks and clocked time",
  requires: ["desk"],
  permissions: ["desk.week"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.my-week", section: "time", group: "today",
      label: { en: "My week", ar: "أسبوعي" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee", "it"], route: at("week"),
      keywords: "week timesheet tasks time clocked hours summary send " +
        "manager weekly note" },
  ]),
});
