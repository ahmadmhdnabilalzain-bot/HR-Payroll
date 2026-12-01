/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.feature-switches",
  ],
  sections: [
    "feature-switches",
  ],
  reducers: [
    "feature-switch",
    "feature-switch-undo",
  ],
  stateKeys: [
    "featureOn", "featureLog", "nextFeatureEdit",
  ],
  slices: 1,
};
