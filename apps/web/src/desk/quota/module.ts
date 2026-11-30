// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Sales quota balancer (LEDGER 24j): a proposal for the sales head with
 * its basis shown. On for every sector by default; a tenant switches it
 * off in its configuration (`modules["desk-quota"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Sales quota balancer",
  requires: ["desk"],
  permissions: ["desk.quota"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.quota", section: "people", group: "checks",
      label: { en: "Sales quota balancer", ar: "موازنة حصص المبيعات" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("quota"),
      keywords: "sales quota target allocation split capacity leave " +
        "team proposal share balance head" },
  ]),
});
