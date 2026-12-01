/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "competency.framework", "competency.assess", "competency.gaps",
  ],
  sections: [
    "perf-competency",
  ],
  reducers: [
    "comp-save", "comp-remove", "comp-assess",
  ],
  stateKeys: [
    "perfCompetencies", "perfAssessments", "nextCompetency",
    "nextAssessment",
  ],
  slices: 1,
};
