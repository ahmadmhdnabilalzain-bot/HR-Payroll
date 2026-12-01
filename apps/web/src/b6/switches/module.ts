// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { defineModule } from "../../kernel/define";

declare module "../../demo/state" {
  interface SectionMap { b6: true }
}

/**
 * The switches of the four B6 time features (LEDGER B6). The area id
 * `b6.switches` is not a feature id, so it is always listed; the four
 * features' own areas are hidden by b6/gate.ts while their switch is off.
 * Only HR and the General manager see it (the roles below).
 */
export default defineModule({
  id: "b6-switches",
  title: "Time switches",
  sections: ["b6"],
  areas: () => [{ group: "b6", areas: [
    { id: "b6.switches", section: "setup", group: "time",
      label: { en: "Time switches", ar: "مفاتيح الوقت" },
      // planned: not in navigation, All pages or search while the four
      // features are off (golden story). Reached by URL; the URL guard
      // (UNLISTED in nav/registry.ts) keeps it to HR and the GM.
      status: "planned", archetype: "custom", roles: ["hr", "gm"],
      noIt: true, route: { section: "b6" },
      keywords: "time switches reader location streaks leaderboard " +
        "mileage on off" },
  ] }],
});
