/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.mid-month-change",
  ],
  sections: [
    "midmonth",
  ],
  reducers: [
    "midmonth-policy", "midmonth-add", "midmonth-signoff",
  ],
  stateKeys: [
    "midPolicy", "midChanges",
  ],
  slices: 1,
};
