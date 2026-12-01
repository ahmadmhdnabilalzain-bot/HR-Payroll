// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { W } from "./words";

/**
 * The Feature switches page, in Setup under Access and sign-off. HR and
 * the General manager only: the IT manager does not switch features
 * (`noIt`). It is always listed, so the switches can be reached to
 * turn a feature on.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.feature-switches", section: "setup", group: "access",
    label: { en: W.title.en, ar: W.title.ar },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "feature-switches" },
    keywords: `${W.keywords.en} ${W.keywords.ar}` },
];
