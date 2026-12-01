/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.readers", "time.reader-runs",
  ],
  sections: [
    "readers",
  ],
  reducers: [
    "rs-switch", "rs-run",
  ],
  stateKeys: [
    "readerSync", "readerRuns", "readerPunches",
  ],
  slices: 1,
};
