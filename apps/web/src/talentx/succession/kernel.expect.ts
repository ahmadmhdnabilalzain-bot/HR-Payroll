/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "succession.map", "succession.pools", "succession.report",
  ],
  sections: [
    "talent-succession",
  ],
  reducers: [
    "succ-do", "succ-undo",
  ],
  stateKeys: [
    "nextSucc", "succEvents",
  ],
  slices: 1,
};
