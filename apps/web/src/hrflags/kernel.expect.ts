/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.pay-policy",
  ],
  sections: [
    "paypolicy",
  ],
  itemKinds: [
    "shortfall",
  ],
  fixKinds: [
    "shortfall",
  ],
  reducers: [
    "hrf-paypolicy", "hrf-short-reason", "hrf-short-decide",
  ],
  stateKeys: [
    "payPolicy", "shortNotes",
  ],
  slices: 1,
};
