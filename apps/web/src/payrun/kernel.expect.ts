/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.check", "pay.runcorr",
  ],
  reducers: [
    "rf-chain", "rf-check", "rf-check-undo", "rf-resubmit", "rf-issue",
    "rf-submit", "rf-result", "rf-close", "pc-create", "pc-sign",
    "pc-decline", "pc-void",
  ],
  stateKeys: [
    "runFlow", "payCorr",
  ],
  slices: 2,
};
