/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "learning.home", "learning.catalogue", "learning.paths",
    "learning.expiring", "me.learning", "reports.learning",
  ],
  sections: [
    "learning",
  ],
  itemKinds: [
    "learning",
  ],
  fixKinds: [
    "learning",
  ],
  reducers: [
    "learn-log", "learn-unlog",
  ],
  stateKeys: [
    "learnLog", "nextLearn",
  ],
  slices: 1,
};
