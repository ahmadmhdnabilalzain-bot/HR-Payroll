// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Policy against practice (LEDGER 24g item 4): differences to review
 * between a written policy line and what the company's own records
 * show. On for every sector by default; a tenant switches it off in its
 * configuration (`modules["desk-policygap"].enabled`). HR and the
 * General manager only.
 */
export default defineModule({
  id: IDEA,
  title: "Policy against practice",
  requires: ["desk"],
  permissions: ["desk.policy-gap"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.policy-gap", section: "people", group: "checks",
      label: { en: "Policy against practice",
        ar: "السياسة مقابل الممارسة" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("policy-gap"),
      keywords: "policy practice difference gap notice probation " +
        "advance loan sign off levels review written records" },
  ]),
});
