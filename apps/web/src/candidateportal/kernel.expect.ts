/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [],
  sections: ["candidate"],
  reducers: [
    "cand-link", "cand-sync", "cand-stop", "cand-ask",
    "cand-upload", "cand-offer",
  ],
  stateKeys: ["candLinks"],
  slices: 1,
};
