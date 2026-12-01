/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "benefits.catalogue",
    "benefits.report",
  ],
  sections: [
    "benefits",
  ],
  reducers: [
    "ben-item-add", "ben-item-edit", "ben-item-end",
    "ben-request", "ben-decide", "ben-end-record",
  ],
  stateKeys: [
    "benItems", "benRecords",
  ],
  slices: 1,
};
