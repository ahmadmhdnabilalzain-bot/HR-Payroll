/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.check",
  ],
  reducers: [
    "rf-chain", "rf-check", "rf-check-undo", "rf-resubmit", "rf-issue",
    "rf-submit", "rf-result", "rf-close",
  ],
  stateKeys: [
    "runFlow",
  ],
  slices: 1,
};
