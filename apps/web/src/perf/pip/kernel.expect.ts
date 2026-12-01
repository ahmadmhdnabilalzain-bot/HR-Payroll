/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pip.plans",
  ],
  sections: [
    "perf-pip",
  ],
  reducers: [
    "pip-open", "pip-goal-add", "pip-review-save", "pip-ack", "pip-reply",
    "pip-signoff", "pip-close",
  ],
  stateKeys: [
    "perfPlans", "nextPipPlan",
  ],
  slices: 1,
};
