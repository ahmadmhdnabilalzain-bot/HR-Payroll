// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Declared-travel residence tracker (LEDGER 24g item 5, as ruled): only
 * trips the person declares themselves; no place, login or device is
 * read. On for every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-residence"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Days outside the UAE from declared trips",
  requires: ["desk"],
  permissions: ["desk.residence"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.residence", section: "people", group: "checks",
      label: { en: "Days outside the UAE",
        ar: "أيام الإقامة خارج الدولة" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("residence"),
      keywords: "residence visa days outside uae abroad trip travel " +
        "declared limit alert away" },
    { id: "desk.my-residence", section: "me", group: "mine",
      label: { en: "My trips abroad", ar: "رحلاتي خارج الدولة" },
      status: "live", archetype: "custom", roles: ["manager", "employee"],
      route: at("residence"),
      keywords: "residence trip travel declare days away abroad my" },
  ]),
});
