// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Calendar focus protection and meeting cost (LEDGER 24i). On for every
 * sector by default; a tenant switches it off in its configuration
 * (`modules["desk-focus"].enabled`). It reads the company calendar
 * through a port (when, how long, who; never a title or any content).
 */
export default defineModule({
  id: IDEA,
  title: "Calendar focus and meeting cost",
  requires: ["desk"],
  permissions: ["desk.focus"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.focus", section: "time", group: "today",
      label: { en: "Calendar focus", ar: "تركيز التقويم" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee"], route: at("focus"),
      keywords: "calendar focus time block meeting cost move organiser " +
        "suggestion grade band team" },
  ]),
});
