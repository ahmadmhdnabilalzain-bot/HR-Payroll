// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Draft branches for bonus pools (LEDGER 24n: a draft, then sign-off
 * before it counts). On for every sector by default; a tenant switches
 * it off in its configuration (`modules["desk-bonus"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Bonus pool drafts with sign-off before they count",
  requires: ["desk"],
  permissions: ["desk.bonus"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.bonus", section: "pay", group: "changes",
      label: { en: "Bonus pool drafts", ar: "مسودات مجمع المكافآت" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("bonus"),
      keywords: "bonus pool draft branch split share compare sign off " +
        "scenario proposal annual bonus allocation" },
  ]),
});
