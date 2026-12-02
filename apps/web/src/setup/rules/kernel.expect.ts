/**
 * What this change adds to the Setup rules module, read by
 * tests/unit/kernel-registry.test.ts: one reducer action (the version a
 * Setup save makes) and one state key (the versions made in Setup). No
 * new slice, area or section.
 */
export default {
  areas: [],
  sections: [],
  reducers: ["setup-version"],
  stateKeys: ["setupVersions"],
  slices: 0,
};
