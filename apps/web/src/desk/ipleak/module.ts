// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * The leaver checklist for company information (LEDGER 24h: a
 * checklist and an access review of company systems the company owns;
 * no personal-account monitoring). On for every sector by default; a
 * tenant switches it off in its configuration
 * (`modules["desk-ipleak"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Leaver checklist for company information",
  requires: ["desk"],
  permissions: ["desk.ip-leak"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.ip-leak", section: "people", group: "moves",
      label: { en: "Leaver checklist", ar: "قائمة مراجعة المغادرين" },
      status: "live", archetype: "custom", roles: ["hr", "gm", "it"],
      route: at("ip-leak"),
      keywords: "exit leaver offboarding checklist access revoke " +
        "devices handover confidentiality credentials rotation log " +
        "company systems information protection" },
  ]),
});
