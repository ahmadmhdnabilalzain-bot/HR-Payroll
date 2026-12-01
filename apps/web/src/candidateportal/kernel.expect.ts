/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [],
  sections: ["candidate"],
  reducers: [
    "cand-settings", "cand-link", "cand-sync", "cand-stop", "cand-ask",
    "cand-upload", "cand-offer",
  ],
  stateKeys: ["candSettings", "candLinks"],
  slices: 1,
};
