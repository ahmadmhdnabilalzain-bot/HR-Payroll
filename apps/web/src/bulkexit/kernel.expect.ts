/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.bulk-settle", "pay.resettle",
  ],
  sections: [
    "bulkexit",
  ],
  reducers: [
    "bx-book", "bx-unbook", "bx-pay", "bx-pay-undo", "bx-run", "bx-run-sign",
    "bx-run-decline", "bx-run-paid", "bx-run-undo",
  ],
  stateKeys: [
    "bulkExit",
  ],
  slices: 1,
};
