/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "budgets.plan", "budgets.actual", "budgets.approval",
  ],
  sections: [
    "budgets",
  ],
  reducers: [
    "bud-new", "bud-cc-save", "bud-submit", "bud-takeback", "bud-decide",
    "bud-discard", "bud-reason", "bud-reason-decide", "bud-settings",
  ],
  stateKeys: [
    "budgets",
  ],
  slices: 1,
};
