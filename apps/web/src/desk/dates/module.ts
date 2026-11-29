// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./model";

/**
 * Leave dates with team cover (LEDGER 24n). On for every sector by
 * default; a tenant switches it off in its configuration
 * (`modules["desk-dates"].enabled`). It records nothing and reads the
 * company calendar only through the clash checker when that is on.
 */
export default defineModule({
  id: IDEA,
  title: "Leave dates with team cover",
  requires: ["desk"],
  permissions: ["desk.dates"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.dates", section: "time", group: "leave",
      label: { en: "Check dates", ar: "فحص التواريخ" },
      status: "live", archetype: "custom",
      roles: ["hr", "gm", "manager", "employee", "it"], route: at("dates"),
      keywords: "leave dates team cover who is away overlap holiday " +
        "calendar before you ask coverage picker" },
  ]),
});
