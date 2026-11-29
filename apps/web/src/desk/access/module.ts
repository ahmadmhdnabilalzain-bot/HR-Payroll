// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Access review for leavers (exit IP protection, LEDGER 24h: company
 * systems only). On for every sector by default; a tenant switches it
 * off in its configuration (`modules["desk-access"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Access review for people who leave",
  requires: ["desk"],
  permissions: ["desk.access"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.access", section: "people", group: "moves",
      label: { en: "Access review", ar: "مراجعة الصلاحيات" },
      status: "live", archetype: "custom", roles: ["hr", "gm", "it"],
      route: at("access"),
      keywords: "exit leaver access review systems close revoke email " +
        "drive vpn badge equipment ip protection company files" },
  ]),
});
