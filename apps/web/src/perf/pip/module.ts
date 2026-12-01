// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { pipAudit } from "./audit";
import {
  PIP_INITIAL,
  type PipAction,
  type PipSlice,
  reducePip,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends PipSlice {}
  interface ActionMap { pip: PipAction }
  interface SectionMap { "perf-pip": true }
}

const TYPES = {
  "pip-open": true, "pip-goal-add": true, "pip-review-save": true,
  "pip-ack": true, "pip-reply": true, "pip-signoff": true,
  "pip-close": true,
} as const;

/**
 * Performance improvement plans (feature `pip`, off by default). The
 * screens are wrapped in PerfGate; the area id `pip.plans` starts with
 * the feature id, so perf/switches/mirror.ts hides it while off.
 */
export default defineModule({
  id: "perf-pip",
  title: "Performance improvement plans",
  sections: ["perf-pip"],
  slices: () => [
    slice<PipAction>({ id: "pip", initial: PIP_INITIAL, types: TYPES,
      reduce: reducePip }),
  ],
  areas: () => [{ group: "pip", areas: [
    { id: "pip.plans", section: "people", group: "growth",
      label: { en: "Improvement plans", ar: "خطط التحسين" },
      status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
      noIt: true, route: { section: "perf-pip" },
      keywords: "performance improvement plan PIP goals reviews sign off " +
        "outcome letter support" },
  ] }],
  audit: () => [audit<PipAction>(TYPES, (a, c) => pipAudit(a, c))],
});
