/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "people.review360", "people.ninebox", "me.feedback-requests",
    "me.360-result",
  ],
  sections: [
    "review360",
  ],
  reducers: [
    "r360-log", "r360-unlog",
  ],
  stateKeys: [
    "r360Log", "nextR360",
  ],
  slices: 1,
};
