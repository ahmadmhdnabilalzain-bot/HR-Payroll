/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "values.list", "values.report", "values.setup",
  ],
  sections: [
    "perf-values",
  ],
  reducers: [
    "val-save", "val-remove",
  ],
  stateKeys: [
    "perfValues", "nextValue",
  ],
  slices: 1,
};
