import { defineModule } from "../kernel/define";
import type { Area } from "../nav/types";

/**
 * The Setup switch page for the three B3 features. It owns no state:
 * each feature keeps its own switch (see b3/features.ts). Its area is
 * always listed, because its id prefix is not a feature id.
 */
declare module "../demo/state" {
  interface SectionMap { "b3-extras": true }
}

const AREA: Area = { id: "b3setup.setup", section: "setup", group: "people",
  label: { en: "Optional features", ar: "ميزات اختيارية" },
  status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
  route: { section: "b3-extras" },
  keywords: "optional features switch on off pre-boarding candidate " +
    "portal benefits perks catalogue" };

export default defineModule({
  id: "b3-optional",
  title: "Optional features",
  sections: ["b3-extras"],
  areas: () => [{ group: "b3setup", areas: [AREA] }],
});
