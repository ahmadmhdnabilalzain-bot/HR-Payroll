/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "exppolicy.setup", "exppolicy.breaches", "exppolicy.reports",
    "exppolicy.mine",
  ],
  sections: [
    "exppolicy",
  ],
  reducers: [
    "exp-policy-save", "exp-policy-exception",
  ],
  stateKeys: [
    "expPolicy", "expExceptions",
  ],
  slices: 1,
};
