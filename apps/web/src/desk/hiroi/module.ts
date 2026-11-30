// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Hiring return and revenue per head (LEDGER 24h). On for every sector
 * by default; a tenant switches it off in its configuration
 * (`modules["desk-hiroi"].enabled`). Revenue is never assumed: it is a
 * company-entered figure per department or comes through the revenue
 * port (demo adapter here).
 */
export default defineModule({
  id: IDEA,
  title: "Hiring return and revenue per head",
  requires: ["desk"],
  permissions: ["desk.hiroi"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.hiroi", section: "people", group: "checks",
      label: { en: "Hiring return", ar: "عائد التوظيف" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("hiroi"),
      keywords: "hiring return revenue per head cost per head payback " +
        "department requisition estimate headcount productivity" },
  ]),
});
