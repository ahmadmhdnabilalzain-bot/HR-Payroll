import type { Role } from "../demo/state";
import { FEATURE_OFF, mirrorFeatures, type FeatureId, type FeatureOn }
  from "./mirror";

/**
 * The Setup switches of the three optional features. One slice; every
 * change names who, their role and the demo's date. Off by default, so
 * the sample company's pages, goldens and headline figures never move.
 * Only HR and the General manager flip them.
 */
export interface FeatureSwitchEdit {
  id: number;
  feature: FeatureId;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
}

export interface FeatureSwitchSlice {
  featureOn: FeatureOn;
  featureLog: FeatureSwitchEdit[];
  nextFeatureEdit: number;
}

export type FeatureSwitchAction = { type: "feature-switch";
  feature: FeatureId; on: boolean; by: string; role: Role; at: string };

export const FEATURE_SWITCH_INITIAL: FeatureSwitchSlice = {
  featureOn: { ...FEATURE_OFF }, featureLog: [], nextFeatureEdit: 1 };

export function reduceFeatureSwitch<S extends FeatureSwitchSlice>(s: S,
  a: FeatureSwitchAction): S {
  if (s.featureOn[a.feature] === a.on) return s;
  if (a.role !== "hr" && a.role !== "gm") return s;
  const featureOn = { ...s.featureOn, [a.feature]: a.on };
  mirrorFeatures(featureOn);
  return { ...s, featureOn, nextFeatureEdit: s.nextFeatureEdit + 1,
    featureLog: [{ id: s.nextFeatureEdit, feature: a.feature, on: a.on,
      by: a.by, role: a.role, at: a.at }, ...s.featureLog] };
}
