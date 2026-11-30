/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "people.letter-library", "people.letter-batches",
  ],
  sections: [
    "mailmerge",
  ],
  reducers: [
    "mm-template-save", "mm-batch",
  ],
  stateKeys: [
    "mmTemplates", "mmBatches", "mmSeq",
  ],
  slices: 1,
};
