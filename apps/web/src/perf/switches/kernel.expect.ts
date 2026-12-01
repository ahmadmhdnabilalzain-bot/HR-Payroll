/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "perfsw.setup",
  ],
  sections: [
    "perf-extras",
  ],
  reducers: [
    "perf-switch", "perf-switch-undo",
  ],
  stateKeys: [
    "perfOn", "perfLog", "nextPerfEdit",
  ],
  slices: 1,
};
