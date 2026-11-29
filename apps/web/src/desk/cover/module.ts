// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Cover while away (absence shield, LEDGER 24j). On for every sector by
 * default; a tenant switches it off in its configuration
 * (`modules["desk-cover"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Cover while away",
  requires: ["desk"],
  permissions: ["desk.cover"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.cover", section: "time", group: "leave",
      label: { en: "Cover while away", ar: "التغطية أثناء الغياب" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager"], route: at("cover"),
      keywords: "absence shield cover away leave backup brief handover " +
        "tasks colleague holiday" },
  ]),
});
