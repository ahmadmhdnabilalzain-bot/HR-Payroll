/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "me.resign",
  ],
  sections: [
    "resign",
  ],
  itemKinds: [
    "resign",
  ],
  fixKinds: [
    "resign",
  ],
  reducers: [
    "resign-new", "resign-mark", "resign-unmark", "resign-change",
    "resign-change-undo",
  ],
  stateKeys: [
    "resignations", "resignMarks", "nextResign", "resignChanges",
  ],
  slices: 1,
};
