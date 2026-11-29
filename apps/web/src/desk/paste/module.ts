// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Write a leave request in words (paste-to-draft, LEDGER 24n). On for
 * every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-paste"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Write a leave request in your own words",
  requires: ["desk"],
  permissions: ["desk.paste"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.paste", section: "me", group: "mine",
      label: { en: "Write a leave request", ar: "اكتب طلب إجازة" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee", "it"], route: at("paste"),
      keywords: "paste draft write leave request in words message " +
        "holiday sick annual dates understood send" },
  ]),
});
