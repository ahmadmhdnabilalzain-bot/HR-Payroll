/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.data-import",
  ],
  sections: [
    "dimport",
  ],
  reducers: [
    "di-dryrun", "di-commit", "di-rollback", "di-rollback-sign",
    "di-rollback-cancel", "di-settings",
  ],
  stateKeys: [
    "diBatches", "diSeq", "diRuns", "diRunSeq", "diSettings",
  ],
  slices: 1,
};
