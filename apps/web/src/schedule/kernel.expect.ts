/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "schedule.list", "schedule.log",
  ],
  sections: [
    "schedule",
  ],
  reducers: [
    "sched-add", "sched-pause", "sched-resume", "sched-delete", "sched-run",
  ],
  stateKeys: [
    "schedAdded", "schedMarks", "schedRuns", "schedSeq",
  ],
  slices: 1,
};
