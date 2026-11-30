// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Corporate tax disallowed-expense flags (LEDGER 24j). On for every
 * sector by default; a tenant switches it off in its configuration
 * (`modules["desk-ctflags"].enabled`). Flags are questions for the
 * finance team, never advice and never a filing claim.
 */
export default defineModule({
  id: IDEA,
  title: "Corporate tax expense flags",
  requires: ["desk"],
  permissions: ["desk.ct-flags"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.ct-flags", section: "people", group: "checks",
      label: { en: "Corporate tax flags", ar: "تنبيهات ضريبة الشركات" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("ct-flags"),
      keywords: "corporate tax disallowed expense fines entertainment " +
        "gifts donation flag ledger finance deductible question" },
  ]),
});
