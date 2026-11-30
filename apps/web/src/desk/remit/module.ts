// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Remittance split (LEDGER 24h, 24q): a person's own instruction for
 * money after their salary has been paid, to give to a licensed
 * partner. Nothing here moves money or changes how pay is made. On for
 * every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-remit"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Remittance split",
  requires: ["desk"],
  permissions: ["desk.remit"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.remit", section: "me", group: "mine",
      label: { en: "Remittance split", ar: "تقسيم التحويلات" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee"], route: at("remit"),
      keywords: "remittance split send money abroad family currency " +
        "percentage fixed amount partner after salary instruction" },
  ]),
});
