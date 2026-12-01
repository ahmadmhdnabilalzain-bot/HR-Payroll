// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { hirePlusAudit } from "./audit";
import {
  HIREPLUS_INITIAL,
  reduceHirePlus,
  type HirePlusAction,
  type HirePlusSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends HirePlusSlice {}
  interface ActionMap { hireplus: HirePlusAction }
  interface SectionMap { "hire-extras": true }
}

const TYPES = { "hireplus-switch": true, "hireplus-switch-undo": true } as
  const;

/** The switches of the six hiring extras (all OFF by default). The
 * switches page is always listed in Setup for HR and the General manager;
 * each feature's own areas are hidden while its switch is off. */
const AREAS: readonly Area[] = [
  { id: "hireplus.setup", section: "setup", group: "people",
    label: { en: "Hiring extras", ar: "إضافات التوظيف" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "hire-extras" },
    keywords: "hiring extras switch on off stages internal job board " +
      "job boards video interview links candidate tags saved searches " +
      "background check provider" },
];

export default defineModule({
  id: "hireplus",
  title: "Hiring extras",
  sections: ["hire-extras"],
  slices: () => [
    slice<HirePlusAction>({ id: "hireplus", initial: HIREPLUS_INITIAL,
      types: TYPES, reduce: reduceHirePlus }),
  ],
  areas: () => [{ group: "hireplus", areas: AREAS }],
  audit: () => [audit<HirePlusAction>(TYPES, (a, c) => hirePlusAudit(a, c))],
});
