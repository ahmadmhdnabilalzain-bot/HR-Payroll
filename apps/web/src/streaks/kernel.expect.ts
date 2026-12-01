/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.streaks", "time.streak-team",
  ],
  sections: [
    "streaks",
  ],
  reducers: [
    "streak-view", "streak-board",
  ],
  stateKeys: [
    "streakOn", "boardOn",
  ],
  slices: 1,
};
