import type { FeatureOn } from "../feature-switch/mirror";

/**
 * Benefits and perks' switch is the feature switch
 * (feature-switch/state.ts): off unless HR or the General manager turns
 * the benefits feature on. This module only reads it. Records only:
 * nothing here touches the pay run.
 */
export const benEnabled = (s: { featureOn: FeatureOn }): boolean =>
  s.featureOn.benefits;
