/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "assess.interviews", "assess.sets", "assess.results",
  ],
  sections: [
    "talent-assess",
  ],
  reducers: [
    "assess-do", "assess-undo",
  ],
  stateKeys: [
    "assessLog", "nextAssess",
  ],
  slices: 1,
};
