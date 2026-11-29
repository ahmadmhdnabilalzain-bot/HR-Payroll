// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Outsourced-vendor SLA verifier (LEDGER 24k). On for every sector by
 * default; a tenant switches it off in its configuration
 * (`modules["desk-vendors"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Outsourced vendors: agreed hours against check-ins",
  requires: ["desk"],
  permissions: ["desk.vendors"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.vendors", section: "people", group: "checks",
      label: { en: "Outsourced vendors", ar: "المتعاقدون الخارجيون" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("vendors"),
      keywords: "vendor outsourced contractor sla service level hours " +
        "check in cleaning security invoice deduction shortfall" },
  ]),
});
