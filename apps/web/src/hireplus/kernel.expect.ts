/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "hireplus.setup",
  ],
  sections: [
    "hire-extras",
  ],
  reducers: [
    "hireplus-switch", "hireplus-switch-undo",
  ],
  stateKeys: [
    "hireOn", "hireLog", "nextHireEdit",
  ],
  slices: 1,
};
