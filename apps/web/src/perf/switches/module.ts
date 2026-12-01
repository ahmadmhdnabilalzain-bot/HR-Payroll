// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { perfSwitchAudit } from "./audit";
import {
  PERF_SWITCH_INITIAL,
  type PerfSwitchAction,
  type PerfSwitchSlice,
  reducePerfSwitch,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends PerfSwitchSlice {}
  interface ActionMap { perfswitch: PerfSwitchAction }
  interface SectionMap { "perf-extras": true }
}

const TYPES = { "perf-switch": true, "perf-switch-undo": true } as const;

/**
 * The switches of the four performance extras (improvement plans,
 * continuous feedback, competencies, core values). The area id
 * `perfsw.setup` is not a feature id, so it is always listed; each
 * feature's own areas are hidden by perf/switches/mirror.ts while off.
 */
export default defineModule({
  id: "perf-switches",
  title: "Performance extras",
  sections: ["perf-extras"],
  slices: () => [
    slice<PerfSwitchAction>({ id: "perfswitch",
      initial: PERF_SWITCH_INITIAL, types: TYPES,
      reduce: reducePerfSwitch }),
  ],
  areas: () => [{ group: "perfsw", areas: [
    { id: "perfsw.setup", section: "setup", group: "people",
      label: { en: "Performance extras", ar: "إضافات الأداء" },
      status: "live", archetype: "custom", roles: ["hr", "gm"],
      noIt: true, route: { section: "perf-extras" },
      keywords: "performance extras switch on off improvement plans " +
        "continuous feedback competencies core values" },
  ] }],
  audit: () => [audit<PerfSwitchAction>(TYPES, (a, c) =>
    perfSwitchAudit(a, c))],
});
