/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.second-step",
  ],
  sections: [
    "second-step",
  ],
  reducers: [
    "second-step-config", "second-step-record", "second-step-tick",
  ],
  stateKeys: [
    "secondStepConfig", "secondStepLog", "secondStepChanges",
    "secondStepClock", "nextSecondStep",
  ],
  slices: 1,
};
