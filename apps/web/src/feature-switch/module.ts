import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { featureSwitchAudit } from "./audit";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
  type FeatureSwitchAction,
  type FeatureSwitchSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends FeatureSwitchSlice {}
  interface ActionMap { featureswitch: FeatureSwitchAction }
  interface SectionMap { "feature-switches": true }
}

const TYPES = { "feature-switch": true, "feature-switch-undo": true } as const;

/**
 * The Setup switches of the six optional features (projects, the
 * revenue forecast, the demo connectors, pre-boarding, the candidate
 * portal, benefits and perks). Each is OFF by default; HR and
 * the General manager turn it on, and the switch decides the navigation
 * and the section views through mirror.ts. Every flip writes one line.
 */
export default defineModule({
  id: "feature-switch",
  title: "Feature switches",
  sections: ["feature-switches"],
  slices: () => [
    slice<FeatureSwitchAction>({ id: "featureswitch",
      initial: FEATURE_SWITCH_INITIAL, types: TYPES,
      reduce: reduceFeatureSwitch }),
  ],
  areas: () => [{ group: "featureswitch", areas: AREAS }],
  audit: () => [audit<FeatureSwitchAction>(TYPES, (a, c) =>
    featureSwitchAudit(a, c))],
});
