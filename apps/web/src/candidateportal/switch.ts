import type { FeatureOn } from "../feature-switch/mirror";

/**
 * The candidate portal's switch is the feature switch
 * (feature-switch/state.ts): off unless HR or the General manager turns
 * the candidate feature on. This module only reads it.
 */
export const candEnabled = (s: { featureOn: FeatureOn }): boolean =>
  s.featureOn.candidate;
