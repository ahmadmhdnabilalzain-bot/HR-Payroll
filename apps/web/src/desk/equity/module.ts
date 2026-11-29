// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Share plans (equity and pool view, LEDGER 24j: figures typed by the
 * finance team). On for every sector by default; a tenant switches it
 * off in its configuration (`modules["desk-equity"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Share plans: units, vesting and the entered price",
  requires: ["desk"],
  permissions: ["desk.equity"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.equity", section: "pay", group: "owed",
      label: { en: "Share plans", ar: "خطط الأسهم" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("equity"),
      keywords: "equity share plan units phantom vesting cliff pool " +
        "holders incentive statement finance price" },
  ]),
});
