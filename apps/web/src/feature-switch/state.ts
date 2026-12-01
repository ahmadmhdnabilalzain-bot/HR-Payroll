import type { Role } from "../demo/state";
import { FEATURE_OFF, mirrorFeatures, type FeatureId, type FeatureOn }
  from "./mirror";

/**
 * The Setup switches of the three optional features. One slice; every
 * change names who, their role and the demo's date. Off by default, so
 * the sample company's pages, goldens and headline figures never move.
 * Only HR and the General manager flip them. The log is only added to:
 * an undo is a new entry that flips back, and the entry it undoes is
 * marked `undone`. Only the latest change of a feature can be undone.
 */
export interface FeatureSwitchEdit {
  id: number;
  feature: FeatureId;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  /** True once a later undo has taken this change back. */
  undone: boolean;
  /** The entry this one undoes, when it is an undo. */
  undoes?: number;
}

export interface FeatureSwitchSlice {
  featureOn: FeatureOn;
  featureLog: FeatureSwitchEdit[];
  nextFeatureEdit: number;
}

export type FeatureSwitchAction =
  | { type: "feature-switch"; feature: FeatureId; on: boolean; by: string;
    role: Role; at: string }
  | { type: "feature-switch-undo"; id: number; by: string; role: Role;
    at: string };

export const FEATURE_SWITCH_INITIAL: FeatureSwitchSlice = {
  featureOn: { ...FEATURE_OFF }, featureLog: [], nextFeatureEdit: 1 };

export function reduceFeatureSwitch<S extends FeatureSwitchSlice>(s: S,
  a: FeatureSwitchAction): S {
  if (a.role !== "hr" && a.role !== "gm") return s;
  if (a.type === "feature-switch") {
    if (s.featureOn[a.feature] === a.on) return s;
    return record(s, a.feature, a.on, a.by, a.role, a.at, null);
  }
  const target = s.featureLog.find((e) => e.id === a.id);
  if (target === undefined || target.undone) return s;
  // Only the latest change of a feature may be taken back.
  const latest = s.featureLog.find((e) => e.feature === target.feature);
  if (latest?.id !== target.id) return s;
  const marked = { ...s, featureLog: s.featureLog.map((e) => e.id ===
    target.id ? { ...e, undone: true } : e) };
  return record(marked, target.feature, !target.on, a.by, a.role, a.at,
    target.id);
}

/** Adds one log entry and sets the feature, then mirrors the switches. */
function record<S extends FeatureSwitchSlice>(s: S, feature: FeatureId,
  on: boolean, by: string, role: Role, at: string, undoes: number | null)
  : S {
  const featureOn = { ...s.featureOn, [feature]: on };
  mirrorFeatures(featureOn);
  return { ...s, featureOn, nextFeatureEdit: s.nextFeatureEdit + 1,
    featureLog: [{ id: s.nextFeatureEdit, feature, on, by, role, at,
      undone: false, ...(undoes === null ? {} : { undoes }) },
    ...s.featureLog] };
}
