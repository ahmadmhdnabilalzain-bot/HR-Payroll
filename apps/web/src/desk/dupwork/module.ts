// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";
import { at, deskAreas } from "../areas";
import { IDEA } from "./id";

/**
 * Duplicate-work radar (a connector port, LEDGER 24k). On for every
 * sector by default; a tenant switches it off in its configuration
 * (`modules["desk-dupwork"].enabled`).
 */
export default defineModule({
  id: IDEA,
  title: "Duplicate-work radar",
  requires: ["desk"],
  permissions: ["desk.dup-work"],
  areas: () => deskAreas(IDEA, [
    { id: "desk.dup-work", section: "people", group: "checks",
      label: { en: "Duplicate-work radar", ar: "رادار العمل المكرّر" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      route: at("dup-work"),
      keywords: "duplicate work overlap tracker notion jira teams " +
        "similar tasks title radar port" },
  ]),
});
