// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Office-space optimiser from declared attendance only (LEDGER 24h).
 * On for every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-space"].enabled`). No Wi-Fi, badge or
 * location data is read and no one is monitored.
 */
export default defineModule({
  id: IDEA,
  title: "Office space from declared office days",
  requires: ["desk"],
  permissions: ["desk.space"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.space", section: "people", group: "insight",
      label: { en: "Office space", ar: "مساحة المكتب" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("space"),
      keywords: "office space desks seats hot desk sharing ratio " +
        "attendance declared work from home proposal floor zone" },
  ]),
});
