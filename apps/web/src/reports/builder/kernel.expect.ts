/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "reports.builder", "reports.feed", "reports.statutory",
  ],
  reducers: [
    "rb-set", "rb-view-save", "rb-view-remove", "rb-view-share",
    "rb-token-add", "rb-token-revoke", "rb-export",
  ],
  stateKeys: [
    "rbuilder",
  ],
  slices: 1,
};
