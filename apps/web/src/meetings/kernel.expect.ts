/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "ops.meetings",
  ],
  sections: [
    "meetings",
  ],
  reducers: [
    "meeting-create", "meeting-reply", "meeting-reply-undo",
    "meeting-take-time", "meeting-cancel", "meeting-minutes",
    "meeting-task-edit", "meeting-task-accept", "meeting-task-skip",
    "meeting-task-undo",
  ],
  stateKeys: [
    "meetings",
  ],
  slices: 1,
};
